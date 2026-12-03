import clsx from "clsx";
import {
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import { helper } from "@/helper";
import { WEBSITE_URLs } from "@/paths";
import { MessageRecord } from "@/types/message.type";
import { DataAccordion } from "@/ui/components/data-accordion/data-accordion";
import { NumericInput } from "@/ui/components/input/numeric-input";
import { Link } from "@/ui/components/link/link";
import { Switch } from "@/ui/components/switch/switch";
import { TextListManagement } from "@/ui/components/text-list-management/text-list-management";
import { DashboardContext } from "@/ui/context/dashboard.context";
import { useErrorHandler } from "@/ui/hooks/use-error-handler";
import {
  matchPatternToSiteUrl,
  siteUrlTransformer,
} from "@/utils/transformer.util";
import { isValidURL } from "@/utils/validator.util";

import styles from "./data.module.css";

// How browsing data moves, as a numbered path (ADR 0010, 0022): four
// points on one line, in order. The wording follows src/core: excluded sites
// are skipped, hidden words are masked, and items wait for the chosen delay
// before they are sent.
function DataFlow({ delay }: { delay: number }): ReactNode {
  const steps = [
    { tone: styles.mint, title: "Collected", note: "not on excluded sites" },
    { tone: styles.pink, title: "Words masked", note: "your hidden words" },
    delay > 0
      ? {
          tone: styles.lilac,
          title: `Waits ${delay} min`,
          note: "delete it below",
        }
      : {
          tone: styles.lilac,
          title: "Sent at once",
          note: "add a delay to check",
        },
    { tone: styles.pink, title: "Sent, you earn", note: "SWASH for it" },
  ];

  return (
    <div className={styles.flowWrap}>
      <figure className={styles.flowFrame}>
        <figcaption className={styles.flowCaption}>
          <svg viewBox={"0 0 24 24"} aria-hidden={true}>
            <circle cx={12} cy={12} r={9} />
            <path d={"M12 11v5M12 8h.01"} />
          </svg>
          How it works
        </figcaption>
        <ol className={styles.flow}>
          {steps.map((step, index) => (
            <li key={index} className={styles.step}>
              <span className={clsx(styles.dot, step.tone)} aria-hidden={true}>
                {index + 1}
              </span>
              <span className={styles.stepTitle}>{step.title}</span>
              <span className={styles.stepNote}>{step.note}</span>
            </li>
          ))}
        </ol>
      </figure>
    </div>
  );
}

export function Data(): ReactNode {
  const { safeRun } = useErrorHandler();
  const { active, setActive } = useContext(DashboardContext);

  const [messages, setMessages] = useState<MessageRecord[]>([]);
  const [delay, setDelay] = useState<number>(2);
  const [masks, setMasks] = useState<string[]>([]);
  const [filters, setFilters] = useState<string[]>([]);

  const removeMessage = useCallback(
    (record: MessageRecord) => {
      safeRun(async () => {
        await helper("message").remove(record.id);
        setMessages((prevMessages) =>
          prevMessages.filter((dp) => dp.id !== record.id),
        );
      });
    },
    [safeRun],
  );

  // Expired items are sent by the background; drop them here too, so the
  // list (and its timers) does not grow while the page stays open.
  const expireMessage = useCallback((record: MessageRecord) => {
    setMessages((prevMessages) =>
      prevMessages.filter((dp) => dp.id !== record.id),
    );
  }, []);

  // One steady poll for new items every 2 s, paused while the tab is hidden.
  const lastMessageId = useRef<number>(0);
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    const load = () =>
      safeRun(async () => {
        const records = await helper("message").getGreaterThan(
          lastMessageId.current,
        );
        if (records.length === 0) return;
        lastMessageId.current = records.at(-1)?.id || lastMessageId.current;
        setMessages((prevMessages) => {
          const known = new Set(prevMessages.map(({ id }) => id));
          const fresh = records.filter(({ id }) => !known.has(id));
          return fresh.length ? [...prevMessages, ...fresh] : prevMessages;
        });
      });
    const start = () => {
      if (timer || document.visibilityState === "hidden") return;
      load();
      timer = setInterval(load, 2000);
    };
    const stop = () => {
      clearInterval(timer);
      timer = undefined;
    };
    const onVisibility = () =>
      document.visibilityState === "hidden" ? stop() : start();
    start();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [safeRun]);

  useEffect(() => {
    safeRun(async () => {
      const delay = (await helper("preferences").get("delay")) as number;
      setDelay(delay / 60000);
    });

    safeRun(async () => {
      const masks = (await helper("privacy").get("masks")) as string[];
      setMasks(masks);
    });
  }, [safeRun]);

  useEffect(() => {
    safeRun(async () => {
      const filters = await helper("privacy").getFilters();
      setFilters(filters.map(matchPatternToSiteUrl));
    });
  }, [safeRun]);

  return (
    <div className={"flex col gap24"}>
      <div className={"board"}>
        <div className={"stack span-8"}>
          <section
            className={"surface-card flex col gap24"}
            aria-labelledby={"data-waiting"}
          >
            <DataFlow delay={delay} />
            <div className={"card-head"}>
              <h2 id={"data-waiting"} className={"card-title"}>
                Waiting to be sent
              </h2>
              <Link
                url={WEBSITE_URLs.request}
                external
                newTab
                className={styles.link}
              >
                Ask Swash not to share my data
              </Link>
            </div>
            <p className={styles.text}>
              The data collected as you browse is shown here before being added
              to the Swash dataset. If you want time to check the data before it
              gets uploaded, you can adjust the sending delay and delete
              anything that you don’t want to share.
            </p>
            <div>
              <NumericInput
                label={"Delay my data by"}
                stepper
                value={delay}
                setValue={(value) => {
                  safeRun(async () => {
                    if (value < 0) value = 0;
                    if (value > 60) value = 60;

                    await helper("preferences").set("delay", value * 60000);
                    setDelay(value);
                  });
                }}
                unit={delay > 1 ? "minutes" : "minute"}
              />
            </div>
            {messages.length > 0 ? (
              <ul
                className={clsx("flex col gap12", styles.accordion)}
                aria-label={"Items waiting to be sent"}
              >
                {messages.map((item: MessageRecord) => (
                  <DataAccordion
                    key={`item-${item.id}`}
                    item={item}
                    delayMinutes={delay}
                    removeMessage={removeMessage}
                    onExpire={expireMessage}
                  />
                ))}
              </ul>
            ) : null}
          </section>
        </div>

        <div className={"stack span-4 is-flat-narrow"}>
          <section
            className={clsx("surface-card flex col gap12", styles.first, {
              "is-mint": active !== false,
              "is-attn": active === false,
            })}
            aria-labelledby={"data-swash"}
          >
            <div className={"card-head"}>
              <h2 id={"data-swash"} className={"card-title"}>
                {active === false ? (
                  <span className={"attn-mark"} aria-hidden={true} />
                ) : null}
                {active === false ? "Swash is off" : "Swash is on"}
              </h2>
              <div className={"flex align-center gap12"}>
                <span className={"small bold"} aria-hidden={true}>
                  {active === false ? "Off" : "On"}
                </span>
                <Switch
                  checked={active !== false}
                  disabled={active === undefined}
                  onChange={(e) => setActive(e.target.checked)}
                  inputProps={{ "aria-label": "Swash collects data" }}
                />
              </div>
            </div>
            <p>
              {active === false
                ? "Nothing is collected and you earn nothing."
                : "Collecting as you browse. Turn off to pause everything."}
            </p>
          </section>

          <section
            className={"surface-card flex col gap16"}
            aria-labelledby={"data-hidden-words"}
          >
            <h2 id={"data-hidden-words"} className={"card-title"}>
              Hidden words
            </h2>
            <p className={"small muted"}>
              Swash doesn’t collect any sensitive data from you, like your name,
              email, or passwords. If you really want to be sure, you can hide
              certain sensitive words or numbers so they don’t get added to the
              Swash dataset.
            </p>
            <TextListManagement
              placeholder={"Word or number"}
              kind={"word"}
              items={masks}
              onAdd={(value: string) => {
                safeRun(async () => {
                  await helper("privacy").addMask(value);
                  const _masks = new Set(masks);
                  _masks.add(value);
                  setMasks([..._masks]);
                });
              }}
              onRemove={(value: string) => {
                safeRun(async () => {
                  await helper("privacy").removeMask(value);
                  const _masks = new Set(masks);
                  _masks.delete(value);
                  setMasks([..._masks]);
                });
              }}
            />
          </section>

          <section
            className={"surface-card flex col gap16"}
            aria-labelledby={"data-excluded-sites"}
          >
            <h2 id={"data-excluded-sites"} className={"card-title"}>
              Excluded sites
            </h2>
            <p className={"small muted"}>
              If there are some websites where you don’t want Swash to work,
              simply add them here. Swash will then completely ignore them
              unless you remove them from this list. You can add or remove sites
              from your excluded domains list at any time.
            </p>
            <TextListManagement
              placeholder={"Site address"}
              items={filters}
              onAdd={(value: string) => {
                safeRun(async () => {
                  await helper("privacy").addFilter(value);
                  const _filters = new Set(filters);
                  _filters.add(value);
                  setFilters([..._filters]);
                });
              }}
              onRemove={(value: string) => {
                safeRun(async () => {
                  await helper("privacy").removeFilter(value);
                  const _filters = new Set(filters);
                  _filters.delete(value);
                  setFilters([..._filters]);
                });
              }}
              transformer={siteUrlTransformer}
              validator={isValidURL}
            />
          </section>
        </div>
      </div>
    </div>
  );
}
