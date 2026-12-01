import clsx from "clsx";
import { ReactNode, useCallback, useEffect, useMemo, useState } from "react";

import { ButtonColors } from "@/enums/button.enum";
import { helper } from "@/helper";
import { GetCharityInfoRes } from "@/types/api/charity.type";
import { OngoingDonationRes } from "@/types/api/donation.type";
import { Button } from "@/ui/components/button/button";
import { Charity } from "@/ui/components/charity/charity";
import { openDialog } from "@/ui/components/dialog/dialog";
import {
  STOP_DIALOG_TITLE,
  StopDonation,
} from "@/ui/components/donate/stop-donation";
import { SearchEndAdornment } from "@/ui/components/input/end-adornments/search-end-adornment";
import { InputBase } from "@/ui/components/input/input-base";
import { Link } from "@/ui/components/link/link";
import { useErrorHandler } from "@/ui/hooks/use-error-handler";

import styles from "./donation.module.css";

export function Donation(): ReactNode {
  const { safeRun } = useErrorHandler();

  const [charities, setCharities] = useState<GetCharityInfoRes[]>([]);
  // Grid or list, remembered in this page's local storage.
  const [layout, setLayout] = useState<"grid" | "list">(() => {
    try {
      return localStorage.getItem("charityLayout") === "list" ? "list" : "grid";
    } catch {
      return "grid";
    }
  });
  const chooseLayout = (next: "grid" | "list") => {
    setLayout(next);
    try {
      localStorage.setItem("charityLayout", next);
    } catch {
      // Storage can be blocked; the choice then lasts for this visit.
    }
  };
  const [favorite, setFavorite] = useState<string[]>([]);
  const [ongoings, setOngoings] = useState<OngoingDonationRes[]>([]);
  const [searchText, setSearchText] = useState<string>("");

  const filteredCharity = useMemo(() => {
    if (!searchText) return charities;
    const keyword = searchText.toLowerCase();

    return charities.filter((charity) =>
      Object.keys(charity).some((field) =>
        charity[field as keyof GetCharityInfoRes]
          .toLowerCase()
          .includes(keyword),
      ),
    );
  }, [charities, searchText]);

  const onStopDonation = useCallback((id: string) => {
    setOngoings((prev) => prev.filter((row) => row.id !== id));
  }, []);

  useEffect(() => {
    safeRun(async () => {
      const charities = await helper("user").getAvailableDonations();
      setCharities(charities);
    }).then();

    safeRun(async () => {
      const ongoing = await helper("user").getOngoingDonations();
      setOngoings(ongoing);
    }).then();

    safeRun(async () => {
      const favorite = await helper("preferences").getFavoriteCharities();
      setFavorite(favorite);
    }).then();
  }, [safeRun]);

  const getOngoingCharities = useMemo(
    () =>
      ongoings.map((ongoing) => {
        const charity = charities.find(
          (item) => item.id === ongoing.charity_id,
        );
        if (!charity) return;

        return (
          <section
            key={charity.id}
            className={clsx(
              "surface-card is-lilac flex align-center gap24 wrap",
              styles.ongoing,
            )}
            aria-label={`Ongoing donation to ${charity.name}`}
          >
            <img src={charity.logo} alt={""} className={styles.logo} />
            <div className={"flex col"}>
              <p className={"small"}>Ongoing donation</p>
              <p className={"bold"}>{charity.name}</p>
            </div>
            <div className={"flex col"}>
              <p className={"small"}>You give</p>
              <p className={"bold"}>{ongoing.portion}% per day</p>
            </div>
            <div className={styles.stop}>
              <Button
                text={"Stop donating"}
                color={ButtonColors.SECONDARY}
                onClick={() =>
                  openDialog(
                    <StopDonation
                      charity={charity}
                      ongoing={ongoing}
                      onStop={() => {
                        onStopDonation(ongoing.id);
                      }}
                    />,
                    STOP_DIALOG_TITLE,
                  )
                }
              />
            </div>
          </section>
        );
      }),
    [charities, onStopDonation, ongoings],
  );

  return (
    <div className={"flex col gap24"}>
      {ongoings.length > 0 && charities.length > 0 ? (
        <div className={"flex col gap16"}>{getOngoingCharities}</div>
      ) : null}
      <div className={"flex align-end justify-between gap16 wrap"}>
        <div className={"flex col gap4"}>
          <h2 className={"card-title"}>Choose a charity</h2>
          <p className={"muted"}>
            Data for Good enables you to automatically donate the value of your
            data to a social good organisation of your choice.{" "}
            <Link
              url={
                "https://medium.com/swashapp/introducing-data-for-good-philanthropy-in-web-3-2ce57da289e7"
              }
              external
              newTab
              className={"inline-link"}
            >
              Read more about Data for Good
            </Link>
          </p>
        </div>
        <div className={styles.tools}>
          <div
            className={styles.layout}
            role={"group"}
            aria-label={"Show charities as"}
          >
            {(["grid", "list"] as const).map((option) => (
              <button
                key={option}
                type={"button"}
                className={styles.layoutButton}
                aria-pressed={layout === option}
                aria-label={option === "grid" ? "Grid" : "List"}
                onClick={() => chooseLayout(option)}
              >
                <svg viewBox={"0 0 24 24"} aria-hidden={true}>
                  {option === "grid" ? (
                    <path
                      d={"M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"}
                    />
                  ) : (
                    <path d={"M4 6h16M4 12h16M4 18h16"} />
                  )}
                </svg>
              </button>
            ))}
          </div>
          <div className={styles.search}>
            <InputBase
              name={"search"}
              placeholder={"Search the list of charities"}
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              endAdornment={<SearchEndAdornment />}
              inputProps={{ "aria-label": "Search charities" }}
            />
          </div>
        </div>
      </div>
      <div
        key={layout}
        className={layout === "grid" ? "board" : "flex col gap16"}
      >
        {filteredCharity.map((charity) => (
          <Charity
            key={charity.id}
            className={layout === "grid" ? "span-4" : undefined}
            layout={layout}
            charity={charity}
            favorite={favorite.includes(charity.id)}
            ongoing={ongoings.find((item) => item.charity_id === charity.id)}
            onDonate={(ongoing: OngoingDonationRes) => {
              setOngoings((prev) => [...prev, ongoing]);
            }}
            onStop={() => {
              const item = ongoings.find(
                (item) => item.charity_id === charity.id,
              );
              if (item) onStopDonation(item.id);
            }}
          />
        ))}
      </div>
    </div>
  );
}
