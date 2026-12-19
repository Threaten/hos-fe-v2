"use client";
import React, { useState, useEffect, useRef } from "react";
import { SHOP_COLOR, endSentence, shopHours, shopOf, shopPath } from "@/app/utils/shopPaths";
import SocialIcons from "@/app/(main)/components/SocialIcons";
import { buildSocials } from "@/app/(main)/components/InstagramEmbed";
import OpeningStatus from "@/app/components/OpeningStatus";
import Image from "next/image";
import SkeletonImage from "@/app/components/SkeletonImage";
import {
  fetchTenants,
  fetchHomeInformation,
  API_URL,
  type Tenant,
  type HomeInformation,
} from "@/api/queries";
import { getTenantUrl } from "@/app/utils/domain";
import { tenantSiteUrl } from "@/app/utils/tenantServer";
import { RECOLTE_COLOR, RECOLTE_NAME, recolteUrl } from "@/app/(main)/components/BranchSwitcher";

interface WelcomeProps {
  /** Branches and home copy fetched on the server, so the first HTML is complete */
  initialBranches?: Tenant[];
  initialHomeInfo?: HomeInformation | null;
}

export default function Welcome({
  initialBranches = [],
  initialHomeInfo = null,
}: WelcomeProps) {
  const hasInitialData = initialBranches.length > 0 || !!initialHomeInfo;
  const [selectedBranch, setSelectedBranch] = useState("");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [branches, setBranches] = useState<Tenant[]>(initialBranches);
  const [homeInfo, setHomeInfo] = useState<HomeInformation | null>(initialHomeInfo);
  const [loading, setLoading] = useState(!hasInitialData);
  const scrollRef = useRef<HTMLDivElement>(null);
  const bottomScrollRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Fetch data from backend (only when the server could not provide it)
  useEffect(() => {
    if (hasInitialData) return;
    const fetchData = async () => {
      try {
        const [tenantsData, homeData] = await Promise.all([
          fetchTenants(),
          fetchHomeInformation(),
        ]);
        setBranches(tenantsData);
        setHomeInfo(homeData || null);
      } catch {
      } finally {
        setLoading(false);
      }
    };

    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Use tenant addresses for marquee instead of home information addresses
  const addresses = branches
    .filter((t) => t.address)
    .map((t) => ({
      address: t.address!,
      id: t.id,
    }));

  const bottomMarqueeItems = homeInfo?.quote_s_ || [];

  // Randomize quotes once when homeInfo is loaded
  const [randomizedQuotes, setRandomizedQuotes] = useState<
    Array<{ quote: string; id: string }>
  >([]);

  useEffect(() => {
    if (bottomMarqueeItems.length > 0 && randomizedQuotes.length === 0) {
      const shuffled = [...bottomMarqueeItems].sort(() => Math.random() - 0.5);
      setRandomizedQuotes(shuffled);
    }
  }, [bottomMarqueeItems, randomizedQuotes.length]);

  // The two bands slide by CSS (globals.css .welcome-marquee): opening the branch list or any
  // other re-render no longer restarts them. Only the speed is set here: 60 px a second.
  useEffect(() => {
    const tracks = [scrollRef.current, bottomScrollRef.current].filter(Boolean) as HTMLDivElement[];
    const setDuration = (track: HTMLDivElement) =>
      track.style.setProperty("--marquee-duration", `${Math.max(track.scrollWidth / 2 / 60, 1)}s`);
    tracks.forEach(setDuration);
    const observer = new ResizeObserver((entries) => entries.forEach((e) => setDuration(e.target as HTMLDivElement)));
    tracks.forEach((t) => observer.observe(t));
    return () => observer.disconnect();
  }, [addresses.length, randomizedQuotes.length]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#E8E4D9] flex items-center justify-center">
        <div className="text-2xl text-gray-600">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#E8E4D9] flex flex-col relative">
      {/* Mobile background image */}
      <div className="lg:hidden absolute inset-0 z-0">
        <SkeletonImage
          src={homeInfo?.BackgroundImage_forMobile_?.url
            ? `${API_URL}${homeInfo.BackgroundImage_forMobile_.url}`
            : "/media/Asset 6.png"}
          alt="Background"
          fill
          className="object-cover opacity-20"
        />
      </div>

      {/* Top section - Infinite Marquee - Addresses */}
      <div
        className="h-12 w-screen border-b border-[rgb(124,118,89)]/40 overflow-hidden"
      >
        <div ref={scrollRef} className="welcome-marquee flex h-12">
          {/* Duplicate items for seamless loop */}
          {[...addresses, ...addresses].map((item, index) => (
            <React.Fragment key={`marquee-${index}`}>
              <div
                className={` h-12 flex items-center justify-center text-black shrink-0 border-b border-l border-r border-[rgb(124,118,89)]/40 px-6 whitespace-nowrap`}
              >
                <div className="flex items-center gap-3">
                  <span>{item.address}</span>
                </div>
              </div>
              <div className="bg-transparent h-12 flex items-center justify-center shrink-0 border-b border-l border-r border-[rgb(124,118,89)]/40 px-4">
                <div className="flex gap-4">
                  <Image
                    src="/media/Asset 1.png"
                    alt="Phone"
                    width={24}
                    height={24}
                  />
                  <Image
                    src="/media/Asset 2.png"
                    alt="Email"
                    width={24}
                    height={24}
                  />
                  <Image
                    src="/media/Asset 3.png"
                    alt="Location"
                    width={24}
                    height={24}
                  />
                </div>
              </div>
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Upper right image */}
      <div className="hidden lg:block absolute top-16 right-8 w-[350px] h-[350px]">
        <SkeletonImage
          src="/media/Asset 7.png"
          alt="Decoration"
          fill
          className="object-contain"
        />
      </div>

      {/* Upper left text - Catch Phrase 1 */}
      <div className="absolute top-16 lg:left-8 left-0 right-0 lg:right-auto lg:translate-x-0 text-gray-800 text-sm w-auto lg:text-left text-center px-4 lg:px-0">
        <div className="text-2xl md:text-3xl font-bold italic leading-tight">
          {homeInfo?.CatchPhrase1?.split(",").map((part, i, arr) => (
            <React.Fragment key={i}>
              {part.trim()}
              {i < arr.length - 1 && ","}
              {i < arr.length - 1 && <br />}
            </React.Fragment>
          )) || "Loading..."}
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 flex items-center justify-center px-8">
        <div className="w-full max-w-md">
          {/* Center content */}
          <div className="text-center space-y-8">
            {/* Title */}
            <h1 className="italic text-4xl tracking-tight text-black">house of senses</h1>

            {/* Dropdown */}
            <div className="flex justify-center">
              <div ref={dropdownRef} className="relative w-full max-w-xs">
                {/* Dropdown Button */}
                <button
                  onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                  aria-expanded={isDropdownOpen}
                  className="w-full px-6 py-4 bg-black text-white rounded-3xl text-base font-normal italic cursor-pointer border border-black shadow-lg flex items-center justify-between"
                >
                  <span>{selectedBranch || 'pick your "home"'}</span>
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="white"
                    className={`w-4 h-4 transition-transform ${
                      isDropdownOpen ? "rotate-180" : ""
                    }`}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>
                </button>

                {/* Custom Dropdown Menu: always rendered so each branch is a real,
                    crawlable link in the HTML; hidden until opened */}
                <nav
                  aria-label="Our restaurants"
                  className={`absolute w-full mt-0 bg-white rounded-3xl border border-gray-300 shadow-xl overflow-hidden z-10 ${isDropdownOpen ? "" : "hidden"}`}
                >
                    {branches.map((branch, index) => {
                      // As in the site footer: "red bistro x butter club", the branch's status, address and
                      // accounts, then the shop's line (its hours) and its own accounts
                      const shop = shopOf(branch);
                      const home = `${tenantSiteUrl(branch.domain)}/`;
                      const shopHref = shop ? `${tenantSiteUrl(branch.domain)}${shopPath(shop, "en")}` : "";
                      const go = (e: React.MouseEvent, local: string) => {
                        // Use the current host (e.g. *.localhost in development)
                        e.preventDefault();
                        setIsDropdownOpen(false);
                        window.location.href = local;
                      };
                      const toHome = (e: React.MouseEvent) => {
                        setSelectedBranch(branch.name.toLowerCase());
                        go(e, getTenantUrl(branch.domain));
                      };
                      const toShop = (e: React.MouseEvent) => go(e, `${getTenantUrl(branch.domain)}${shopPath(shop!, "en")}`);
                      const bakeryHours = shopHours(shop, "en");
                      const shopAccounts = shop ? ({ name: shop.name, instagram: shop.instagram, threads: shop.threads } as typeof branch) : null;
                      return (
                        <div
                          key={branch.name}
                          className={`px-6 py-4 text-left text-black ${index !== branches.length - 1 ? "border-b border-gray-300" : ""}`}
                        >
                          <p className="italic text-[1rem]">
                            <a href={home} onClick={toHome} className="whitespace-nowrap hover:opacity-70 transition-opacity" style={{ color: branch.mainColor || undefined }}>
                              {branch.name.toLowerCase()}
                            </a>
                            {shop && (
                              <>
                                <span className="text-gray-400"> x </span>
                                <a href={shopHref} onClick={toShop} className="whitespace-nowrap hover:opacity-70 transition-opacity" style={{ color: SHOP_COLOR }}>
                                  {shop.name.replace(/^the\s+/i, "").toLowerCase()}
                                </a>
                              </>
                            )}
                          </p>
                          <a href={home} onClick={toHome} className="flex flex-col hover:opacity-70 transition-opacity">
                            <OpeningStatus branch={branch} variant="status" className="text-[0.8rem] text-gray-600 mt-0.5" />
                            {branch.address && <span className="text-[0.78rem] text-gray-500">{branch.address}</span>}
                          </a>
                          <SocialIcons tenant={branch} className="mt-2.5" iconClassName="w-3.5 h-3.5" />
                          {shop && (bakeryHours || (shopAccounts && buildSocials(shopAccounts).length > 0)) && (
                            <div className="mt-3">
                              <a href={shopHref} onClick={toShop} className="block hover:opacity-70 transition-opacity">
                                <span className="block italic text-[1rem] whitespace-nowrap" style={{ color: SHOP_COLOR }}>
                                  {shop.name.replace(/^the\s+/i, "").toLowerCase()}
                                </span>
                                {bakeryHours && <span className="block text-[0.78rem] leading-snug text-gray-500 mt-0.5">{endSentence(`Open ${bakeryHours}`)}</span>}
                              </a>
                              <SocialIcons tenant={shopAccounts} className="mt-2" iconClassName="w-3.5 h-3.5" />
                            </div>
                          )}
                        </div>
                      );
                    })}
                    {/* Récolte de Saison, the jam, sauce and syrup shop (a site of its own, not a branch) */}
                    <div className="px-6 py-4 text-left text-black border-t border-gray-300">
                      <a href={recolteUrl("en")} className="block hover:opacity-70 transition-opacity">
                        <span className="block italic text-[1rem] whitespace-nowrap" style={{ color: RECOLTE_COLOR }}>{RECOLTE_NAME}</span>
                        <span className="block text-[0.8rem] text-gray-600 mt-0.5">Seasonal jams, sauces and syrups</span>
                        <span className="block text-[0.78rem] text-gray-500">Online shop, delivered across Vietnam</span>
                      </a>
                    </div>
                </nav>
              </div>
            </div>
          </div>

          {/* Right illustration */}
        </div>
      </div>

      {/* Bottom left image */}
      <div className="hidden lg:block absolute bottom-16 left-8 w-[350px] h-[350px]">
        <SkeletonImage
          src="/media/Asset 5.png"
          alt="Decoration"
          fill
          className="object-contain"
        />
      </div>

      {/* Catch Phrase 2 */}
      <div className="absolute text-3xl bottom-16 lg:right-8 left-0 lg:left-auto right-0 text-gray-800 w-auto lg:text-right text-center px-4 lg:px-0">
        <div className="text-2xl md:text-3xl bold italic font-extrabold leading-tight">
          {homeInfo?.CatchPhrase2?.split(",").map((part, i, arr) => (
            <React.Fragment key={i}>
              {part.trim()}
              {i < arr.length - 1 && ","}
              {i < arr.length - 1 && <br />}
            </React.Fragment>
          )) || "Loading..."}
        </div>
      </div>

      {/* Bottom section - Reversed Marquee - Quotes */}
      <div
        className="h-12 w-screen border-t border-[rgb(124,118,89)]/40 overflow-hidden"
      >
        <div ref={bottomScrollRef} className="welcome-marquee welcome-marquee--reverse flex h-12">
          {[...randomizedQuotes, ...randomizedQuotes].map((item, index) => (
            <div
              key={`quote-${index}-${item.id}`}
              className={` h-12 flex items-center justify-center shrink-0 border-t border-l border-r border-[rgb(124,118,89)]/40 px-6 whitespace-nowrap`}
            >
              {item.quote}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
