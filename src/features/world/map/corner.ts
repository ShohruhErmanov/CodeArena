/** The card is on the left, and on the right from the `md` width on, like all of the information about the place. */
const BESIDE_JOB = " max-md:[@media(max-height:32rem)]:pl-[17.5rem] md:[@media(max-height:32rem)]:pr-[18rem]";
/**
 * Where a prompt appears (a building's door, a car's door): in the middle at the bottom, beside the mini-map where the
 * window is too narrow for both; on phones at the top, away from the controls. While the player has a job its card stands
 * there too: the prompt then goes below it, or beside it on a phone held sideways.
 */
export const promptPlace = (touch: boolean, besideMap: boolean, working: boolean) =>
  `${working ? "top-44" : "top-24"} ${touch
    ? "md:top-auto md:bottom-8 [@media(max-height:32rem)]:top-28 md:[@media(max-height:32rem)]:top-28 md:[@media(max-height:32rem)]:bottom-auto" + (working ? BESIDE_JOB : "")
    : `md:top-auto md:bottom-8 ${besideMap ? "md:pl-[20.5rem] xl:pl-4" : ""}`}`;
