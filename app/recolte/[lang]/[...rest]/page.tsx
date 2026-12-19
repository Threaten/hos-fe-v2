import { notFound } from "next/navigation";

/** Catches every unknown Récolte address so it gets the Récolte 404, not the main site's */
export default function Unknown() {
  notFound();
}
