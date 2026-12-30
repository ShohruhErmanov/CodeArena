import { callAboutMission } from "./briefing";
import { currentMission, useCareerStore } from "./store";
import { createWatch } from "./watch";

const LOOK_MS = 250;

/** Reports what the player does in the city to the tutorial and lets the guide call, until the returned function is called. */
export function watchPlayer(): () => void {
  const look = createWatch();
  const timer = setInterval(() => {
    const { tutorial, note } = useCareerStore.getState();
    const mission = currentMission(tutorial);
    if (mission) for (const step of look(mission)) note(step);
    callAboutMission();
  }, LOOK_MS);
  return () => clearInterval(timer);
}
