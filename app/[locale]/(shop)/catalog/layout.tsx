// app/(shop)/catalog/layout.tsx
import { ReactNode } from "react";

export default function CatalogLayout({
  children,
  modal,   // <- must exist and be spelled exactly like the slot
}: {
  children: ReactNode;
  modal: ReactNode;
}) {
  return (
    <>
      {children}
      {modal}
    </>
  );
}