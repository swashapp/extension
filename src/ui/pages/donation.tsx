import clsx from "clsx";
import { ReactNode, useCallback, useEffect, useMemo, useState } from "react";

import { ButtonColors } from "@/enums/button.enum";
import { helper } from "@/helper";
import { GetCharityInfoRes } from "@/types/api/charity.type";
import { OngoingDonationRes } from "@/types/api/donation.type";
import { Button } from "@/ui/components/button/button";
import { Charity } from "@/ui/components/charity/charity";
import { openDialog } from "@/ui/components/dialog/dialog";
import { StopDonation } from "@/ui/components/donate/stop-donation";
import { SearchEndAdornment } from "@/ui/components/input/end-adornments/search-end-adornment";
import { InputBase } from "@/ui/components/input/input-base";
import { Link } from "@/ui/components/link/link";
import { PageAd } from "@/ui/components/page-ad/page-ad";
import { useErrorHandler } from "@/ui/hooks/use-error-handler";

import styles from "./donation.module.css";

export function Donation(): ReactNode {
  const { safeRun } = useErrorHandler();

  const [charities, setCharities] = useState<GetCharityInfoRes[]>([]);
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
              "surface-card is-mint flex align-center gap24 wrap",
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
                text={"Stop Donating"}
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
      <div className={"board"}>
        {filteredCharity.map((charity) => (
          <Charity
            key={charity.id}
            className={"span-4"}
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
      <PageAd placement={"end"} />
    </div>
  );
}
