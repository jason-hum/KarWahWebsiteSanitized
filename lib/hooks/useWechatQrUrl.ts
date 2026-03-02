"use client";

import { useEffect, useState } from "react";

const FALLBACK_QR_URL = "/wechat-qr.png";
const API_PATH = "/api/wechat-qr";

export function useWechatQrUrl() {
  const [url, setUrl] = useState(FALLBACK_QR_URL);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    fetch(API_PATH, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active) return;
        if (data?.url) {
          setUrl(data.url);
        }
      })
      .catch(() => {
        /* ignore */
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  return url;
}
