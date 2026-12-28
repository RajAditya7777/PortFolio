/** Cal.com's booking calendar, loaded from their site the first time someone wants to book. */
const SCRIPT = "https://app.cal.com/embed/embed.js";

type Call = (...args: unknown[]) => void;
type Queue = Call & { q: unknown[][] };
type Cal = Queue & { ns: Record<string, Queue>; loaded?: boolean };

declare global {
  interface Window {
    Cal?: Cal;
  }
}

function createQueue(): Queue {
  const queue = ((...args: unknown[]) => void queue.q.push(args)) as Queue;
  queue.q = [];
  return queue;
}

/** Their script takes over whatever has been queued here by the time it arrives. */
function getCal(onError: () => void) {
  if (window.Cal) return window.Cal;
  const cal = Object.assign(createQueue(), { ns: {}, loaded: true }) as Cal;
  window.Cal = cal;
  const script = document.createElement("script");
  script.src = SCRIPT;
  script.onerror = () => {
    script.remove();
    delete window.Cal;
    onError();
  };
  document.head.append(script);
  return cal;
}

type CalendarOptions = { element: HTMLElement; link: string; brand: string; onReady: () => void; onError: () => void };

/** Puts the calendar for one meeting, such as "name/30min", inside an element. */
export function showCalendar({ element, link, brand, onReady, onError }: CalendarOptions) {
  const cal = getCal(onError);
  const name = link.replace(/\W/g, "-");
  if (!cal.ns[name]) {
    cal.ns[name] = createQueue();
    cal.ns[name]("init", name, { origin: "https://app.cal.com" });
    cal("initNamespace", name);
  }
  const calendar = cal.ns[name];
  calendar("inline", { elementOrSelector: element, calLink: link, config: { layout: "month_view", theme: "light" } });
  calendar("ui", { theme: "light", cssVarsPerTheme: { light: { "cal-brand": brand } }, hideEventTypeDetails: false, layout: "month_view" });
  calendar("on", { action: "linkReady", callback: onReady });
  calendar("on", { action: "linkFailed", callback: onError });
}
