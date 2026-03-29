const http = require("http");
const fs = require("fs");
const path = require("path");
const { URL } = require("url");

const host = "127.0.0.1";
const port = 3000;
const staticDir = path.join(__dirname, "launcher-static");
const sites = require("./packages/shared/src/launcher-sites.json");

loadEnvFiles([path.join(__dirname, ".env.local"), path.join(__dirname, ".env")]);

const OPENROUTER_API_URL = "https://openrouter.ai/api/v1/chat/completions";
const OPENROUTER_MODEL = process.env.OPENROUTER_MODEL || "google/gemma-3-27b-it:free";
const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY || "";
const OPENROUTER_FALLBACK_MODELS = (process.env.OPENROUTER_FALLBACK_MODELS || "google/gemma-3-12b-it:free")
  .split(",")
  .map((model) => model.trim())
  .filter(Boolean);
const TRANSLATION_CACHE_TTL_MS = 10 * 60 * 1000;

const translationMemory = {
  hello: {
    ko: "\\uC548\\uB155\\uD558\\uC138\\uC694",
    ja: "\\u3053\\u3093\\u306B\\u3061\\u306F",
    zh_cn: "\\u4F60\\u597D",
    zh_tw: "\\u4F60\\u597D",
    en: "hello",
    he: "\\u05E9\\u05DC\\u05D5\\u05DD",
    hi: "\\u0928\\u092E\\u0938\\u094D\\u0924\\u0947",
    pt_br: "ola",
    id: "halo",
    ar: "\\u0645\\u0631\\u062D\\u0628\\u0627",
    ru: "\\u043F\\u0440\\u0438\\u0432\\u0435\\u0442",
    vi: "xin chao",
    fa: "\\u0633\\u0644\\u0627\\u0645",
    de: "hallo",
    fr: "bonjour",
    cs: "ahoj",
    tr: "merhaba",
  },
};

const translationCache = new Map();

function loadEnvFiles(filePaths) {
  filePaths.forEach((filePath) => {
    if (!fs.existsSync(filePath)) return;
    const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
    lines.forEach((line) => {
      const trimmedLine = line.trim();
      if (!trimmedLine || trimmedLine.startsWith("#")) return;
      const separatorIndex = trimmedLine.indexOf("=");
      if (separatorIndex === -1) return;
      const key = trimmedLine.slice(0, separatorIndex).trim();
      let value = trimmedLine.slice(separatorIndex + 1).trim();
      if ((value.startsWith("\"") && value.endsWith("\"")) || (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1);
      }
      if (!(key in process.env)) process.env[key] = value;
    });
  });
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload, null, 2));
}

function sendFile(res, filePath, contentType) {
  fs.readFile(filePath, (error, data) => {
    if (error) {
      sendJson(res, 404, { success: false, error: { code: "NOT_FOUND", message: "File not found." } });
      return;
    }
    res.writeHead(200, { "Content-Type": contentType });
    res.end(data);
  });
}

function collectRequestBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
    });
    req.on("end", () => resolve(body));
    req.on("error", reject);
  });
}

function normalizeLanguageForComparison(language) {
  return String(language || "")
    .trim()
    .toLowerCase()
    .split("-")[0];
}

function decodeTranslationMemoryValue(value) {
  return String(value).replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

function detectLanguage(query) {
  if (/[\u3131-\u314e\uac00-\ud7a3]/.test(query)) return "ko";
  if (/[\u3040-\u30ff]/.test(query)) return "ja";
  if (/[\u4e00-\u9fff]/.test(query)) return "zh";
  if (/[\u0400-\u04ff]/.test(query)) return "ru";
  if (/[\u0590-\u05ff]/.test(query)) return "he";
  if (/[\u0900-\u097f]/.test(query)) return "hi";
  if (/[\u0600-\u06ff]/.test(query)) return "ar";
  if (/\b(merhaba|arama|haber)\b/i.test(query)) return "tr";
  if (/\b(ola|pesquisa|noticias)\b/i.test(query)) return "pt";
  if (/\b(bonjour|recherche|actualites)\b/i.test(query)) return "fr";
  if (/\b(hallo|suche|nachrichten)\b/i.test(query)) return "de";
  if (/\b(ahoj|vyhledavani|zpravy)\b/i.test(query)) return "cs";
  if (/\b(xin chao|tim kiem|tin tuc)\b/i.test(query)) return "vi";
  if (/\b(halo|pencarian|berita)\b/i.test(query)) return "id";
  return "en";
}

function fallbackTranslateQuery(query, groupKey, targetLanguage) {
  const trimmedQuery = String(query || "").trim();
  if (!trimmedQuery) return "";

  const sourceLanguage = detectLanguage(trimmedQuery);
  if (normalizeLanguageForComparison(sourceLanguage) === normalizeLanguageForComparison(targetLanguage)) {
    return trimmedQuery;
  }

  const directMatch = translationMemory[trimmedQuery];
  if (directMatch && directMatch[groupKey]) return decodeTranslationMemoryValue(directMatch[groupKey]);

  const normalizedMatch = translationMemory[trimmedQuery.toLowerCase()];
  if (normalizedMatch && normalizedMatch[groupKey]) return decodeTranslationMemoryValue(normalizedMatch[groupKey]);

  return trimmedQuery;
}

function fallbackSuggestions(query, limit) {
  const trimmedQuery = String(query || "").trim();
  if (!trimmedQuery) return [];
  return [
    trimmedQuery,
    `${trimmedQuery} review`,
    `${trimmedQuery} price`,
    `${trimmedQuery} news`,
    `${trimmedQuery} guide`,
  ].slice(0, limit);
}

function extractJsonObject(text) {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1 || end < start) return null;
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    return null;
  }
}

function buildTranslationCacheKey(query, groups) {
  const queryKey = String(query || "").trim().toLowerCase();
  const groupKey = groups
    .map((group) => `${group.groupKey}:${group.targetLanguage}`)
    .sort()
    .join("|");
  return `${detectLanguage(queryKey)}::${queryKey}::${groupKey}`;
}

function getCachedTranslationResult(cacheKey) {
  const cachedValue = translationCache.get(cacheKey);
  if (!cachedValue) return null;
  if (cachedValue.expiresAt <= Date.now()) {
    translationCache.delete(cacheKey);
    return null;
  }
  return cachedValue.value;
}

function setCachedTranslationResult(cacheKey, value) {
  translationCache.set(cacheKey, {
    expiresAt: Date.now() + TRANSLATION_CACHE_TTL_MS,
    value,
  });
}

async function callOpenRouterJson(prompt) {
  if (!OPENROUTER_API_KEY) {
    return { success: false, error: "OPENROUTER_API_KEY_MISSING" };
  }

  const candidateModels = [OPENROUTER_MODEL, ...OPENROUTER_FALLBACK_MODELS.filter((model) => model !== OPENROUTER_MODEL)];
  const attemptErrors = [];

  for (const model of candidateModels) {
    try {
      const response = await fetch(OPENROUTER_API_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${OPENROUTER_API_KEY}`,
          "Content-Type": "application/json",
          "HTTP-Referer": "http://127.0.0.1:3000",
          "X-Title": "Global Search Platform Launcher MVP",
        },
        body: JSON.stringify({
          model,
          provider: { allow_fallbacks: true },
          messages: [{ role: "user", content: prompt }],
        }),
      });

      if (!response.ok) {
        let errorMessage = `${model} -> OPENROUTER_${response.status}`;
        try {
          const errorPayload = await response.json();
          const apiMessage = errorPayload?.error?.message;
          if (apiMessage) errorMessage = `${errorMessage}: ${apiMessage}`;
        } catch {
          try {
            const errorText = await response.text();
            if (errorText) errorMessage = `${errorMessage}: ${errorText}`;
          } catch {
            // ignore
          }
        }
        attemptErrors.push(errorMessage);
        continue;
      }

      const payload = await response.json();
      const content = payload?.choices?.[0]?.message?.content || "";
      const parsed = typeof content === "string" ? extractJsonObject(content) : null;
      if (!parsed || typeof parsed !== "object") {
        attemptErrors.push(`${model} -> OPENROUTER_INVALID_JSON: ${String(content).slice(0, 300)}`);
        continue;
      }

      return { success: true, source: "openrouter", model, data: parsed };
    } catch {
      attemptErrors.push(`${model} -> OPENROUTER_REQUEST_FAILED`);
    }
  }

  return { success: false, source: "fallback", error: attemptErrors.join(" | ") };
}

function collectTranslationGroups(query, selectedSiteRecords) {
  const sourceLanguage = detectLanguage(query);
  const groupMap = new Map();

  selectedSiteRecords.forEach((site) => {
    const groupKey = site.translationGroupKey || site.language;
    if (!groupMap.has(groupKey)) {
      groupMap.set(groupKey, {
        groupKey,
        targetLanguage: site.language,
        siteIds: [],
        regions: [],
      });
    }

    const group = groupMap.get(groupKey);
    group.siteIds.push(site.siteId);
    group.regions.push(site.region);
  });

  const allGroups = [...groupMap.values()];
  const passThroughGroups = allGroups.filter(
    (group) => normalizeLanguageForComparison(sourceLanguage) === normalizeLanguageForComparison(group.targetLanguage),
  );
  const translatableGroups = allGroups.filter(
    (group) => normalizeLanguageForComparison(sourceLanguage) !== normalizeLanguageForComparison(group.targetLanguage),
  );

  return {
    sourceLanguage,
    allGroups,
    passThroughGroups,
    translatableGroups,
  };
}

async function translateQueryMap(query, selectedSiteRecords) {
  const trimmedQuery = String(query || "").trim();
  const { sourceLanguage, allGroups, translatableGroups } = collectTranslationGroups(trimmedQuery, selectedSiteRecords);
  const fallbackMap = Object.fromEntries(
    allGroups.map((group) => [group.groupKey, fallbackTranslateQuery(trimmedQuery, group.groupKey, group.targetLanguage)]),
  );

  if (!trimmedQuery) {
    return {
      source: "empty",
      model: null,
      error: null,
      sourceLanguage,
      translations: fallbackMap,
      groups: allGroups,
      cacheHit: false,
    };
  }

  if (translatableGroups.length === 0) {
    return {
      source: "passthrough",
      model: null,
      error: null,
      sourceLanguage,
      translations: fallbackMap,
      groups: allGroups,
      cacheHit: false,
    };
  }

  const cacheKey = buildTranslationCacheKey(trimmedQuery, translatableGroups);
  const cachedResult = getCachedTranslationResult(cacheKey);
  if (cachedResult) {
    return {
      ...cachedResult,
      translations: { ...fallbackMap, ...cachedResult.translations },
      groups: allGroups,
      sourceLanguage,
      cacheHit: true,
    };
  }

  const translationLines = translatableGroups.map((group) => {
    return `- key: ${group.groupKey}, language: ${group.targetLanguage}, regions: ${group.regions.join(", ")}, sites: ${group.siteIds.join(", ")}`;
  });

  const prompt = [
    "Translate the search query for localized web search.",
    "Return JSON only.",
    "The JSON object keys must exactly match the requested keys.",
    "Do not add explanations, markdown, or nested structures.",
    `Source language: ${sourceLanguage}`,
    "Translate only the query text so it works naturally in each target market.",
    "Requested targets:",
    ...translationLines,
    `Query: ${trimmedQuery}`,
  ].join("\n");

  const result = await callOpenRouterJson(prompt);
  if (!result.success) {
    return {
      source: "fallback",
      model: null,
      error: result.error,
      sourceLanguage,
      translations: fallbackMap,
      groups: allGroups,
      cacheHit: false,
    };
  }

  const aiTranslations = Object.fromEntries(
    translatableGroups.map((group) => [group.groupKey, String(result.data[group.groupKey] || "").trim() || fallbackMap[group.groupKey]]),
  );
  const translations = { ...fallbackMap, ...aiTranslations };
  const cachedValue = {
    source: result.source,
    model: result.model,
    error: null,
    translations: aiTranslations,
  };

  setCachedTranslationResult(cacheKey, cachedValue);

  return {
    ...cachedValue,
    sourceLanguage,
    translations,
    groups: allGroups,
    cacheHit: false,
  };
}

async function buildSuggestions(query, limit) {
  const safeLimit = Math.max(1, Math.min(Number(limit) || 5, 10));
  const fallback = fallbackSuggestions(query, safeLimit);
  if (!String(query || "").trim()) {
    return { source: "empty", model: null, error: null, suggestions: fallback };
  }

  const prompt = [
    "Create search query suggestions.",
    "Return JSON only.",
    'Use exactly this schema: {"suggestions":["...", "..."]}',
    `Generate ${safeLimit} suggestions.`,
    "Suggestions should reflect likely search intents, variations, and follow-up searches.",
    "Do not include numbering.",
    "Do not include explanations.",
    `Original query: ${query}`,
  ].join("\n");

  const result = await callOpenRouterJson(prompt);
  if (!result.success) {
    return { source: "fallback", model: null, error: result.error, suggestions: fallback };
  }

  const suggestions = Array.isArray(result.data.suggestions)
    ? result.data.suggestions.map((item) => String(item).trim()).filter(Boolean).slice(0, safeLimit)
    : [];

  return {
    source: result.source,
    model: result.model,
    error: suggestions.length > 0 ? null : "OPENROUTER_EMPTY_SUGGESTIONS",
    suggestions: suggestions.length > 0 ? suggestions : fallback,
  };
}

async function buildLaunchTargets(query, selectedSites, siteQueries) {
  const selectedSiteRecords = selectedSites.map((siteId) => sites.find((site) => site.siteId === siteId)).filter(Boolean);
  const translationResult = await translateQueryMap(query, selectedSiteRecords);

  const launchTargets = selectedSiteRecords.map((site) => {
    const manualQuery = siteQueries && typeof siteQueries[site.siteId] === "string" ? siteQueries[site.siteId].trim() : "";
    const translatedQuery = manualQuery || translationResult.translations[site.translationGroupKey] || query;
    return {
      siteId: site.siteId,
      siteName: site.siteName,
      region: site.region,
      countryName: site.countryName,
      language: site.language,
      engine: site.engine,
      translationGroupKey: site.translationGroupKey,
      query: translatedQuery,
      url: site.searchUrlTemplate.replace("{query}", encodeURIComponent(translatedQuery)),
    };
  });

  return {
    sourceLanguage: translationResult.sourceLanguage,
    translationSource: translationResult.source,
    translationModel: translationResult.model,
    translationError: translationResult.error,
    translationCacheHit: translationResult.cacheHit,
    launchTargets,
  };
}

async function buildSiteTranslations(query, selectedSites) {
  const selectedSiteRecords = selectedSites.map((siteId) => sites.find((site) => site.siteId === siteId)).filter(Boolean);
  const translationResult = await translateQueryMap(query, selectedSiteRecords);

  return {
    sourceLanguage: translationResult.sourceLanguage,
    translationSource: translationResult.source,
    translationModel: translationResult.model,
    translationError: translationResult.error,
    translationCacheHit: translationResult.cacheHit,
    translationGroupCount: translationResult.groups.length,
    translations: selectedSiteRecords.map((site) => ({
      siteId: site.siteId,
      siteName: site.siteName,
      region: site.region,
      countryName: site.countryName,
      language: site.language,
      engine: site.engine,
      translationGroupKey: site.translationGroupKey,
      translatedQuery: translationResult.translations[site.translationGroupKey] || query,
    })),
  };
}

function createAppServer() {
  return http.createServer(async (req, res) => {
    const requestUrl = new URL(req.url, `http://${host}:${port}`);

    if (req.method === "GET" && requestUrl.pathname === "/") {
      sendFile(res, path.join(staticDir, "index.html"), "text/html; charset=utf-8");
      return;
    }
    if (req.method === "GET" && requestUrl.pathname === "/styles.css") {
      sendFile(res, path.join(staticDir, "styles.css"), "text/css; charset=utf-8");
      return;
    }
    if (req.method === "GET" && requestUrl.pathname === "/app.js") {
      sendFile(res, path.join(staticDir, "app.js"), "application/javascript; charset=utf-8");
      return;
    }

    if (req.method === "GET" && requestUrl.pathname === "/api/v1/meta/health") {
      sendJson(res, 200, {
        success: true,
        data: {
          status: "ok",
          mode: "launcher-mvp",
          translationProvider: OPENROUTER_API_KEY ? "openrouter" : "fallback",
          translationModel: OPENROUTER_MODEL,
          translationFallbackModels: OPENROUTER_FALLBACK_MODELS,
          translationCacheTtlMs: TRANSLATION_CACHE_TTL_MS,
        },
      });
      return;
    }

    if (req.method === "GET" && requestUrl.pathname === "/api/v1/sites") {
      sendJson(res, 200, { success: true, data: { sites } });
      return;
    }

    if (req.method === "POST" && requestUrl.pathname === "/api/v1/translate") {
      try {
        const rawBody = await collectRequestBody(req);
        const body = rawBody ? JSON.parse(rawBody) : {};
        const query = String(body.query || "").trim();
        const selectedSites = Array.isArray(body.selectedSites) ? body.selectedSites : [];
        if (!query) {
          sendJson(res, 400, { success: false, error: { code: "INVALID_QUERY", message: "Search query is required." } });
          return;
        }
        if (selectedSites.length === 0) {
          sendJson(res, 400, { success: false, error: { code: "INVALID_SITE_SELECTION", message: "Select at least one site." } });
          return;
        }
        sendJson(res, 200, { success: true, data: await buildSiteTranslations(query, selectedSites) });
      } catch {
        sendJson(res, 500, { success: false, error: { code: "SERVER_ERROR", message: "Failed to generate translations." } });
      }
      return;
    }

    if (req.method === "POST" && requestUrl.pathname === "/api/v1/suggestions") {
      try {
        const rawBody = await collectRequestBody(req);
        const body = rawBody ? JSON.parse(rawBody) : {};
        const query = String(body.query || "").trim();
        const limit = body.limit;
        if (!query) {
          sendJson(res, 400, { success: false, error: { code: "INVALID_QUERY", message: "Search query is required." } });
          return;
        }
        sendJson(res, 200, { success: true, data: await buildSuggestions(query, limit) });
      } catch {
        sendJson(res, 500, { success: false, error: { code: "SERVER_ERROR", message: "Failed to generate suggestions." } });
      }
      return;
    }

    if (req.method === "POST" && requestUrl.pathname === "/api/v1/launch-preview") {
      try {
        const rawBody = await collectRequestBody(req);
        const body = rawBody ? JSON.parse(rawBody) : {};
        const query = String(body.query || "").trim();
        const selectedSites = Array.isArray(body.selectedSites) ? body.selectedSites : [];
        const siteQueries = typeof body.siteQueries === "object" && body.siteQueries ? body.siteQueries : {};
        if (!query) {
          sendJson(res, 400, { success: false, error: { code: "INVALID_QUERY", message: "Search query is required." } });
          return;
        }
        if (selectedSites.length === 0) {
          sendJson(res, 400, { success: false, error: { code: "INVALID_SITE_SELECTION", message: "Select at least one site." } });
          return;
        }
        const launchData = await buildLaunchTargets(query, selectedSites, siteQueries);
        sendJson(res, 200, {
          success: true,
          data: {
            query,
            sourceLanguage: launchData.sourceLanguage,
            selectedSiteCount: launchData.launchTargets.length,
            translationSource: launchData.translationSource,
            translationModel: launchData.translationModel,
            translationError: launchData.translationError,
            translationCacheHit: launchData.translationCacheHit,
            launchTargets: launchData.launchTargets,
          },
        });
      } catch {
        sendJson(res, 500, { success: false, error: { code: "SERVER_ERROR", message: "Failed to generate launch preview." } });
      }
      return;
    }

    sendJson(res, 404, { success: false, error: { code: "NOT_FOUND", message: "Route not found." } });
  });
}

function startServer() {
  const server = createAppServer();
  server.listen(port, host, () => {
    console.log(`Launcher MVP server running at http://${host}:${port}`);
  });
  return server;
}

module.exports = { createAppServer, startServer, sites };

if (require.main === module) {
  startServer();
}
