import { notFound } from "next/navigation";

/** Catches every unknown Bonne Saison address so it gets the Bonne Saison 404, not the main site's */
export default function Unknown() {
  notFound();
}
