"use client";

import { useRouter } from "next/navigation";
import { BackLink } from "@/src/modules/account/view/components/back-link";
import { useMentorReports } from "@/src/modules/mentor/controller/use-mentor-reports";
import {
  MENTOR_NAME,
  MENTOR_REPORT_KINDS,
  MENTORIA_HREF,
  mentorReportsHref,
  type MentorReportKind,
} from "@/src/modules/mentor/model/mentor-types";
import { MentorReportRow } from "@/src/modules/mentor/view/components/mentor-report-row";
import { LoadingBlock, PageTitle, TextAction, UnderlineTabs } from "@/src/shared/view/components/cognix-ui";
import { LockedContent } from "@/src/shared/view/components/locked-content";

const EMPTY_TEXT: Record<MentorReportKind, string> = {
  weekly: "Ainda não há relatório semanal. Ele sai toda segunda, com a semana que passou, quando você respondeu questões nela.",
  monthly: "Ainda não há relatório mensal. Ele sai todo dia 1º, com o mês que passou, quando você respondeu questões nele.",
};

/**
 * All reports of the Mentoria (`/mentoria/relatorios`), Semanal and Mensal
 * tabs. The tab lives in the URL (`?tipo=mensal`) so going back keeps it.
 */
export function MentorReportsScreen({ kind }: { kind: MentorReportKind }) {
  const router = useRouter();
  const reports = useMentorReports(kind);

  if (reports.locked) {
    return (
      <div>
        <BackLink href={MENTORIA_HREF} />
        <LockedContent />
      </div>
    );
  }

  return (
    <div className="max-w-2xl pb-6">
      <BackLink href={MENTORIA_HREF} />
      <PageTitle title="Relatórios" subtitle={`O balanço de cada semana e de cada mês, com o parecer do ${MENTOR_NAME}.`} />
      <UnderlineTabs
        options={MENTOR_REPORT_KINDS}
        value={kind}
        onChange={(next) => router.replace(mentorReportsHref(next), { scroll: false })}
        ariaLabel="Tipo de relatório"
        idPrefix="relatorios"
      />
      <div id="relatorios-panel" role="tabpanel" aria-labelledby={`relatorios-tab-${kind}`} className="mt-2">
        {reports.loading ? (
          <LoadingBlock label="Abrindo seus relatórios…" />
        ) : reports.failed || reports.items === null ? (
          <div className="grid justify-items-center gap-2 py-16 text-center">
            <p className="text-[15px] text-muted">Não deu para carregar os relatórios.</p>
            <TextAction onClick={reports.reload}>Tentar de novo</TextAction>
          </div>
        ) : reports.items.length === 0 ? (
          <p className="py-6 text-[15px] leading-[1.45] text-muted">{EMPTY_TEXT[kind]}</p>
        ) : (
          <div>
            {reports.items.map((report) => (
              <MentorReportRow key={report.id} report={report} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
