import type { TFunction } from "@/i18n";
import { interiors } from "@/i18n/messages/interiors";

/** Rooms and floors are named by their stable ids; a layout with a new id shows the id until it is translated. */
export const floorLabel = (t: TFunction, id: string): string => (id in interiors.en.floors ? t(`interiors.floors.${id as keyof typeof interiors.en.floors}`) : id);
export const roomLabel = (t: TFunction, id: string): string => (id in interiors.en.rooms ? t(`interiors.rooms.${id as keyof typeof interiors.en.rooms}`) : id);

type Panel = typeof interiors.en.panel;
/** What an exhibit, a stage or a viewpoint tells; written per object id. */
export const objectText = (t: TFunction, id: string): string => (id in interiors.en.panel.objects ? t(`interiors.panel.objects.${id as keyof Panel["objects"]}`) : "");
/** What somebody of this role says. Reception and the director have panels of their own. */
export const staffText = (t: TFunction, role?: string): string =>
  t(`interiors.panel.staff.${role && role in interiors.en.panel.staff ? (role as keyof Panel["staff"]) : "developer"}`);
