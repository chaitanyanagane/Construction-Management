import { DayReport, type DayProps } from "@/components/operations/DayReport";

/** Open the business-day register. */
export default function Page(props: DayProps) {
  return <DayReport {...props} kind="cash" />;
}
