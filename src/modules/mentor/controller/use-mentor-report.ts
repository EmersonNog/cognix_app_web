"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "@/src/lib/api-client";
import { fetchMentorReport, fetchMentorReportPdf } from "@/src/modules/mentor/model/mentor-api";
import type { MentorReport } from "@/src/modules/mentor/model/mentor-types";

/**
 * One report. The first load also writes the mentor's opinion on the server,
 * so it can take a few seconds. Without quota or after a provider failure the
 * report comes without it, and "Tentar de novo" asks for the report again
 * (that GET is the retry) while the numbers stay on screen.
 */
export function useMentorReport(reportId: number) {
  const [data, setData] = useState<MentorReport | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [retryingOpinion, setRetryingOpinion] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadFailed, setDownloadFailed] = useState(false);
  const requestId = useRef(0);

  const request = useCallback(() => {
    const id = ++requestId.current;
    fetchMentorReport(reportId).then(
      (result) => {
        if (id !== requestId.current) return;
        setData(result);
        setError(null);
        setLoading(false);
        setRetryingOpinion(false);
      },
      (err: unknown) => {
        if (id !== requestId.current) return;
        setError(err);
        setLoading(false);
        setRetryingOpinion(false);
      },
    );
  }, [reportId]);

  useEffect(() => {
    const requests = requestId;
    request();
    return () => {
      requests.current++;
    };
  }, [request]);

  return {
    data,
    loading,
    locked: error instanceof ApiError && error.isSubscriptionRequired,
    /** 404: missing or someone else's. */
    notFound: error instanceof ApiError && error.status === 404,
    failed: error != null && data == null,
    reload() {
      setLoading(true);
      setError(null);
      request();
    },
    retryingOpinion,
    retryOpinion() {
      if (retryingOpinion) return;
      setRetryingOpinion(true);
      request();
    },
    downloading,
    downloadFailed,
    /** Direct download: the PDF is fetched with the session token, then saved under the server's name. */
    async downloadPdf() {
      if (!data || downloading) return;
      setDownloading(true);
      setDownloadFailed(false);
      try {
        const { blob, filename } = await fetchMentorReportPdf(data);
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = filename;
        document.body.append(link);
        link.click();
        link.remove();
        // Revoking right away can cancel the download in some browsers.
        window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
      } catch {
        setDownloadFailed(true);
      } finally {
        setDownloading(false);
      }
    },
  };
}
