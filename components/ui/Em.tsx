import { Fragment } from "react";
import { emParts } from "@/lib/view";

/** Renders text where *starred* words become <em> (the gradient accent words in headings). */
export default function Em({ text }: { text: string }) {
  return (
    <>
      {emParts(text).map((p, i) => (p.em ? <em key={i}>{p.t}</em> : <Fragment key={i}>{p.t}</Fragment>))}
    </>
  );
}
