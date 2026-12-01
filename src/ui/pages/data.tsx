import clsx from "clsx";
import { ReactNode, useCallback, useContext, useEffect, useState } from "react";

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
import ClockIcon from "~/images/icons/clock.svg?react";
import CoinsIcon from "~/images/icons/coins.svg?react";
import RemoveIcon from "~/images/icons/remove.svg?react";
import SearchIcon from "~/images/icons/search.svg?react";
import ShieldIcon from "~/images/icons/shield.svg?react";

import styles from "./data.module.css";

// How browsing data moves, in four short steps (ADR 0010, ADR 0017). One
// example item is shown at each step, so masking and the delay are visible.
// The wording follows src/core: excluded sites are skipped, hidden words are
// masked, and items wait for the chosen delay before they are sent.
function DataFlow({ delay }: { delay: number }): ReactNode {
  const minutes = `${delay} ${delay === 1 ? "minute" : "minutes"}`;
  const steps = [
    {
      tone: styles.mint,
      icon: <SearchIcon />,
      title: "You browse",
      text: "Swash collects what you search and visit, except on sites you exclude.",
      sample: (
        <>
          <b>google.com</b>
          <span>flights to lisbon for Alex</span>
        </>
      ),
    },
    {
      tone: styles.yellow,
      icon: <ShieldIcon />,
      title: "Hidden words masked",
      text: "Words and numbers you hide are masked before anything is sent.",
      sample: (
        <>
          <b>google.com</b>
          <span>
            flights to lisbon for{" "}
            <span className={styles.masked}>
              <span>Alex</span>
            </span>
          </span>
        </>
      ),
    },
    {
      tone: styles.lilac,
      icon: <ClockIcon />,
      title: "You can check",
      text:
        delay > 0
          ? `Each item waits here for ${minutes}, so you can delete it.`
          : "Items are sent right away. Add a delay to check them first.",
      sample: (
        <span className={styles.waiting}>
          <svg className={styles.timer} viewBox={"0 0 36 36"}>
            <circle cx={18} cy={18} r={15} />
            <circle cx={18} cy={18} r={15} />
          </svg>
          <span className={"flex col"}>
            <b>google.com</b>
            <span>{delay > 0 ? `Sends in ${minutes}` : "Sends now"}</span>
          </span>
          <RemoveIcon className={styles.bin} />
        </span>
      ),
    },
    {
      tone: styles.lime,
      icon: <CoinsIcon />,
      title: "Sent and paid",
      text: "Items join the Swash dataset, and you earn SWASH for them.",
      sample: (
        <span className={styles.paid}>
          <span className={styles.coin} />
          <b>+ SWASH</b>
        </span>
      ),
    },
  ];

  return (
    <figure className={styles.flowFrame}>
      <figcaption className={styles.flowCaption}>
        <svg viewBox={"0 0 24 24"} aria-hidden={true}>
          <circle cx={12} cy={12} r={9} />
          <path d={"M12 11v5M12 8h.01"} />
        </svg>
        How it works
        <span className={styles.flowNote}>Example item, not your data</span>
      </figcaption>
      <ol
        className={styles.flow}
        aria-label={"How your data is collected and sent"}
      >
        {steps.map((step, index) => (
          <li key={step.title} className={styles.step}>
            <p className={clsx("bold", styles.stepHead)}>
              <span
                className={clsx(styles.stepIcon, step.tone)}
                aria-hidden={true}
              >
                {step.icon}
              </span>
              {index + 1} · {step.title}
            </p>
            <div
              className={clsx(styles.sample, { [styles.lime]: index === 3 })}
              aria-hidden={true}
            >
              {step.sample}
            </div>
            <p className={"small muted"}>{step.text}</p>
          </li>
        ))}
      </ol>
    </figure>
  );
}

export function Data(): ReactNode {
  const { safeRun } = useErrorHandler();
  const { active, setActive } = useContext(DashboardContext);

  const [messages, setMessages] = useState<MessageRecord[]>([]);
  const [lastMessageId, setLastMessageId] = useState<number>(0);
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

  const loadMessages = useCallback(async () => {
    await safeRun(async () => {
      const records = await helper("message").getGreaterThan(lastMessageId);

      const newMessages = records.filter(
        ({ id }) => !messages.some((dp) => dp.id === id),
      );

      if (newMessages.length > 0) {
        setLastMessageId(newMessages.at(-1)?.id || 0);
        setMessages((prevMessages) => [...prevMessages, ...newMessages]);
      }
    });
  }, [lastMessageId, messages, safeRun]);

  useEffect(() => {
    loadMessages();
    const interval = setInterval(loadMessages, 1000);
    return () => clearInterval(interval);
  }, [loadMessages]);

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
                  />
                ))}
              </ul>
            ) : null}
          </section>
        </div>

        <div className={"stack span-4"}>
          <section
            className={clsx("surface-card flex col gap12", {
              "is-lilac": active !== false,
              "is-attn": active === false,
            })}
            aria-labelledby={"data-swash"}
          >
            <div className={"card-head"}>
              <h2 id={"data-swash"} className={"card-title"}>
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
