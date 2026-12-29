import { HttpStatus, Injectable } from "@nestjs/common";
import { NEGOTIATION, OFFER_DAYS, PROBATION_SPRINTS, SPRINT_TICKETS } from "../../config/employment.js";
import { ApiError } from "../../common/http/api-error.js";
import type { Locale } from "../../common/i18n/locale.js";
import { Prisma } from "../../generated/prisma/client.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { AuditService } from "../audit/audit.service.js";
import { CareerIdentityService } from "../career-identity/career-identity.service.js";
import type { Text } from "../companies/text.js";
import { NotificationsService } from "../notifications/notifications.service.js";
import { ApplicationsService } from "../recruitment/applications.service.js";
import { proofOf } from "../recruitment/domain/evidence.js";
import { ResumeService } from "../recruitment/resume.service.js";
import { CONDITIONS } from "./content/common.js";
import { dayOf } from "./content/index.js";
import { answerTo, argumentsFor, canAsk, type Argument } from "./domain/offer.js";
import { termsView, type Terms } from "./domain/terms.js";
import { EmploymentService } from "./employment.service.js";

type Tx = Prisma.TransactionClient;

const OFFER = {
  vacancy: {
    include: {
      company: { include: { people: { orderBy: { sortOrder: "asc" } } } },
      skills: { select: { level: true, skill: { select: { code: true } } } },
    },
  },
} satisfies Prisma.JobOfferInclude;
type Offer = Prisma.JobOfferGetPayload<{ include: typeof OFFER }>;

/** What stands in `job_offers.negotiation`. */
interface Negotiation { ruleVersion: number; asked: number; arguments: Argument[]; answered: number }

const conflict = (code: ConstructorParameters<typeof ApiError>[1], message: string, details?: unknown) => new ApiError(HttpStatus.CONFLICT, code, message, details);
const json = (value: unknown) => value as Prisma.InputJsonValue;
const termsOf = (offer: Offer) => offer.terms as unknown as Terms;

/**
 * The offer at the end of an application. It is written down when the player first opens it, and only then its time runs; when
 * the time is over the next look at it closes it. Declining, or letting it pass, costs nothing.
 */
@Injectable()
export class OffersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly applications: ApplicationsService,
    private readonly resumes: ResumeService,
    private readonly identities: CareerIdentityService,
    private readonly employment: EmploymentService,
    private readonly notifications: NotificationsService,
    private readonly audit: AuditService,
  ) {}

  async one(userId: string, id: string, locale: Locale) {
    return this.change(userId, id, locale, async () => {});
  }

  /** The one time to ask for more. The answer follows from the player's records and stands. */
  async negotiate(userId: string, id: string, pay: number, ip: string | null, locale: Locale) {
    return this.change(userId, id, locale, async (tx, offer, total) => {
      this.requireOpen(offer);
      if (offer.negotiation) throw conflict("ALREADY_NEGOTIATED", "You have already asked for more pay once");
      const { payMin, payMax } = termsOf(offer);
      if (!canAsk(pay, payMin, payMax)) throw new ApiError(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", "Ask for a figure inside the band", { min: payMin, max: payMax, step: NEGOTIATION.step });
      const args = await this.argumentsOf(tx, userId, offer, total);
      const answered = answerTo(pay, payMin, payMax, args);
      const negotiation: Negotiation = { ruleVersion: NEGOTIATION.ruleVersion, asked: pay, arguments: args, answered };
      await tx.jobOffer.update({ where: { applicationId: id }, data: { pay: answered, negotiation: json(negotiation) } });
      await this.audit.record({ actorUserId: userId, action: "OFFER_NEGOTIATED", entityType: "JobOffer", entityId: id, metadata: { asked: pay, answered, ruleVersion: NEGOTIATION.ruleVersion }, ipAddress: ip }, tx);
    });
  }

  /** `move`: whoever has a job at another company leaves it with the same click. Without it, a second job is refused. */
  async accept(userId: string, id: string, move: boolean, ip: string | null, locale: Locale) {
    return this.change(userId, id, locale, async (tx, offer) => {
      // A second click after the first one arrived.
      if (offer.state === "ACCEPTED") return;
      this.requireOpen(offer);
      const { kind, level, probationSprints, mentor, title } = termsOf(offer);
      const { company } = offer.vacancy;
      const { pay, ticketBonus } = offer;
      const employer = await this.identities.employer(tx, userId);
      if (employer === company.code) throw conflict("ALREADY_EMPLOYED", "You already work at this company");
      if (employer && !move) throw conflict("ALREADY_EMPLOYED", "You already have a job. Resign first, or move to the new company");
      const left = employer ? await this.employment.leave(tx, userId, "TRANSFERRED", ip) : null;
      const { id: contract } = await tx.employmentContract.create({ data: { userId, companyCode: company.code, applicationId: id, kind, level, pay, ticketBonus, probationSprints, mentorCode: mentor } });
      await this.close(tx, userId, id, "ACCEPTED");
      await this.identities.setStatus(tx, userId, "EMPLOYED");
      if (left) {
        const before = { kind: left.kind, level: left.level, pay: left.pay, ticketBonus: left.ticketBonus, company: left.company.name };
        await tx.employmentEvent.create({ data: { userId, contractId: contract, type: "TRANSFERRED", before: json(before), after: json({ kind, level, pay, ticketBonus, company: company.name }), evidence: json({ from: left.id }) } });
      }
      await this.notifications.send(tx, { userId, type: left ? "COMPANY_CHANGED" : "EMPLOYMENT_STARTED", params: { contract, company: company.name, vacancy: { ...title } }, dedupeKey: `contract:${contract}:started` });
      await this.audit.record({ actorUserId: userId, action: "EMPLOYMENT_STARTED", entityType: "EmploymentContract", entityId: contract, metadata: { application: id, company: company.code, vacancy: offer.vacancyCode, pay }, ipAddress: ip }, tx);
    });
  }

  async decline(userId: string, id: string, ip: string | null, locale: Locale) {
    return this.change(userId, id, locale, async (tx, offer) => {
      if (offer.state === "DECLINED") return;
      this.requireOpen(offer);
      await this.close(tx, userId, id, "DECLINED");
      await this.audit.record({ actorUserId: userId, action: "OFFER_DECLINED", entityType: "JobOffer", entityId: id, metadata: { vacancy: offer.vacancyCode }, ipAddress: ip }, tx);
    });
  }

  // ─── Helpers ───

  private async change(userId: string, id: string, locale: Locale, work: (tx: Tx, offer: Offer, total: number) => Promise<void>) {
    return this.prisma.$transaction(async (tx) => {
      // Everything one player does about jobs waits for each other here: two offers accepted at once become one contract.
      await this.identities.lock(tx, userId);
      const application = await this.applications.offered(tx, userId, id);
      if (!application) throw new ApiError(HttpStatus.NOT_FOUND, "NOT_FOUND", "Offer not found");
      const known = await tx.jobOffer.count({ where: { applicationId: id } });
      if (known === 0) {
        // Withdrawn before phase 4 knew offers: nothing was ever written down.
        if (application.state !== "OFFER_PENDING") throw new ApiError(HttpStatus.NOT_FOUND, "NOT_FOUND", "Offer not found");
        await this.write(tx, id, application.vacancyCode);
      }
      const offer = await this.read(tx, id);
      if (offer.state === "OPEN" && offer.expiresAt <= new Date()) await this.expire(tx, userId, offer);
      await work(tx, await this.read(tx, id), application.total);
      return this.view(tx, userId, await this.read(tx, id), application.total, locale);
    });
  }

  private read(tx: Tx, applicationId: string): Promise<Offer> {
    return tx.jobOffer.findUniqueOrThrow({ where: { applicationId }, include: OFFER });
  }

  private async write(tx: Tx, applicationId: string, vacancyCode: string) {
    const vacancy = await tx.vacancy.findUniqueOrThrow({ where: { code: vacancyCode }, include: { department: true, company: { include: { people: true } } } });
    const { title, duties } = vacancy.content as unknown as { title: Text; duties: Text[] };
    const { mentor, colleagues, benefits } = dayOf(vacancy.companyCode);
    const at = (staffId: string) => vacancy.company.people.find((p) => p.staffId === staffId)!.code;
    const { role, kind, level, format, payMin, payMax, ticketBonus } = vacancy;
    const terms: Terms = {
      title, duties, benefits, conditions: [...CONDITIONS], department: (vacancy.department.content as unknown as { name: Text }).name,
      role, kind, level, format, payMin, payMax, sprintTickets: SPRINT_TICKETS, probationSprints: PROBATION_SPRINTS[kind],
      hr: at("recruiter"), lead: at("team-lead"), mentor, colleagues: colleagues.map((c) => c.person),
    };
    const expiresAt = new Date(Date.now() + OFFER_DAYS * 86_400_000);
    await tx.jobOffer.create({ data: { applicationId, vacancyCode, terms: json(terms), pay: payMin, ticketBonus, expiresAt } });
  }

  private async expire(tx: Tx, userId: string, { applicationId, vacancyCode, vacancy, terms }: Offer) {
    await this.close(tx, userId, applicationId, "EXPIRED");
    await this.notifications.send(tx, { userId, type: "OFFER_EXPIRED", params: { application: applicationId, company: vacancy.company.name, vacancy: { ...(terms as unknown as Terms).title } }, dedupeKey: `application:${applicationId}:OFFER_EXPIRED` });
    await this.audit.record({ actorUserId: userId, action: "OFFER_EXPIRED", entityType: "JobOffer", entityId: applicationId, metadata: { vacancy: vacancyCode } }, tx);
  }

  private async close(tx: Tx, userId: string, applicationId: string, state: "ACCEPTED" | "DECLINED" | "EXPIRED") {
    await tx.jobOffer.update({ where: { applicationId }, data: { state, decidedAt: new Date() } });
    await this.applications.closeOffer(tx, userId, applicationId, state === "ACCEPTED" ? "OFFER_ACCEPTED" : "OFFER_DECLINED");
  }

  private requireOpen({ state }: Offer) {
    if (state !== "OPEN") throw conflict("OFFER_CLOSED", "This offer is no longer open", { state });
  }

  private async argumentsOf(tx: Tx, userId: string, { vacancy }: Offer, total: number): Promise<Argument[]> {
    const facts = await this.resumes.facts(tx, userId);
    return argumentsFor(total, vacancy.skills.map((s) => ({ proof: proofOf(s.skill.code, s.level, facts) })), facts.projects.length);
  }

  private async view(tx: Tx, userId: string, offer: Offer, total: number, locale: Locale) {
    const { company } = offer.vacancy;
    const { payMin, payMax } = termsOf(offer);
    const asked = offer.negotiation as unknown as Negotiation | null;
    const employer = offer.state === "OPEN" ? await this.identities.employer(tx, userId) : null;
    const canNegotiate = offer.state === "OPEN" && !asked && payMin < payMax;
    return {
      fictional: true,
      application: offer.applicationId,
      state: offer.state,
      company: { code: company.code, name: company.name, buildingId: company.buildingId },
      vacancyCode: offer.vacancyCode,
      ...termsView(termsOf(offer), company.people, locale),
      pay: offer.pay,
      ticketBonus: offer.ticketBonus,
      expiresAt: offer.expiresAt,
      decidedAt: offer.decidedAt,
      /** What speaks for more pay: now, or when it was asked for. */
      negotiation: canNegotiate ? { step: NEGOTIATION.step, arguments: await this.argumentsOf(tx, userId, offer, total), asked: null, answered: null } : asked && { step: NEGOTIATION.step, arguments: asked.arguments, asked: asked.asked, answered: asked.answered },
      /** A job that has to be given up first. */
      employer: employer && (await tx.company.findUniqueOrThrow({ where: { code: employer }, select: { name: true } })).name,
    };
  }
}
