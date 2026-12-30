// hooks/useApi.js
import axiosInstance from "@/lib/axiosInstance";
import { useCallback, useEffect, useRef, useState } from "react";

export const useApi = (initialUrl = "", method = "GET") => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const abortController = useRef(null);

  const cancelRequest = useCallback(() => {
    abortController.current?.abort();
    abortController.current = null;
    setLoading(false);
    setError(null);
  }, []);

  const fetchData = useCallback(
    async (data = null, config = {}, dynamicPath = "") => {
      abortController.current?.abort();
      const controller = new AbortController();
      abortController.current = controller;

      const finalUrl = initialUrl + (dynamicPath || "");

      setLoading(true);
      setError(null);

      try {
        const response = await axiosInstance({
          url: finalUrl,
          method,
          params: config.params,
          data: data || undefined,
          signal: controller.signal,
          ...config,
        });

        if (abortController.current === controller) {
          setLoading(false);
        }
        return response;
      } catch (error) {
        const isCanceled =
          error?.name === "AbortError" ||
          error?.name === "CanceledError" ||
          error?.code === "ERR_CANCELED";

        if (abortController.current !== controller || isCanceled) {
          return;
        }

        setLoading(false);
        setError(error?.response?.data?.message || "Something went wrong");
        throw error;
      }
    },
    [initialUrl, method]
  );

  useEffect(() => {
    return () => abortController.current?.abort();
  }, []);

  return { loading, error, fetchData, cancelRequest };
};
