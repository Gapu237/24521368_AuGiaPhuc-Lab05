import { useContext } from "react";
import { FormContext } from "./FormContext";

export function useFormContext() {
  const context = useContext(FormContext);

  if (context === null) {
    throw new Error("useFormContext must be used within FormProvider");
  }

  return context;
}
