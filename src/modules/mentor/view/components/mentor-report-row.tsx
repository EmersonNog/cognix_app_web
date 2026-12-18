import {
  mentorReportHref,
  mentorReportSummaryLine,
  type MentorReportSummary,
} from "@/src/modules/mentor/model/mentor-types";
import { ListRow } from "@/src/shared/view/components/cognix-ui";

/** One report in the Mentoria section and in the list: title, numbers and "Novo" until it is opened. */
export function MentorReportRow({ report }: { report: MentorReportSummary }) {
  return (
    <ListRow
      href={mentorReportHref(report.id)}
      title={
        <>
          {report.title}
          {!report.seen && (
            // The marca-texto only ever fills a surface, with ink on top.
            <span className="ml-2 inline-block rounded-full bg-highlight px-2 py-0.5 align-[2px] text-[12px] font-semibold leading-none text-on-highlight">
              Novo
            </span>
          )}
        </>
      }
      subtitle={mentorReportSummaryLine(report)}
    />
  );
}
