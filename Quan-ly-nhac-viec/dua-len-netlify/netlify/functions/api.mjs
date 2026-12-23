import {createRequire as __cr} from 'node:module';const require=__cr(import.meta.url);

// ../../../tmp/nl/node_modules/@netlify/runtime-utils/dist/main.js
var getString = (input) => typeof input === "string" ? input : JSON.stringify(input);
var base64Decode = globalThis.Buffer ? (input) => Buffer.from(input, "base64").toString() : (input) => atob(input);
var base64Encode = globalThis.Buffer ? (input) => Buffer.from(getString(input)).toString("base64") : (input) => btoa(getString(input));
var UNIT_TO_MS = { ms: 1, s: 1e3, m: 60 * 1e3, h: 60 * 60 * 1e3, d: 24 * 60 * 60 * 1e3 };
var getEnvironment = () => {
  const { Deno, Netlify, process } = globalThis;
  return Netlify?.env ?? Deno?.env ?? {
    delete: (key) => delete process?.env[key],
    get: (key) => process?.env[key],
    has: (key) => Boolean(process?.env[key]),
    set: (key, value) => {
      if (process?.env) {
        process.env[key] = value;
      }
    },
    toObject: () => process?.env ?? {}
  };
};

// ../../../tmp/nl/node_modules/@netlify/otel/dist/main.js
var GET_TRACER = "__netlify__getTracer";
var getTracer = (name, version) => {
  return globalThis[GET_TRACER]?.(name, version);
};
function withActiveSpan(tracer, name, optionsOrFn, contextOrFn, fn) {
  const func = typeof contextOrFn === "function" ? contextOrFn : typeof optionsOrFn === "function" ? optionsOrFn : fn;
  if (!func) {
    throw new Error("function to execute with active span is missing");
  }
  if (!tracer) {
    return func();
  }
  return tracer.withActiveSpan(name, optionsOrFn, contextOrFn, func);
}

// ../../../tmp/nl/node_modules/@netlify/blobs/dist/chunk-SQCJ2S3G.js
var getEnvironmentContext = () => {
  const context = globalThis.netlifyBlobsContext || getEnvironment().get("NETLIFY_BLOBS_CONTEXT");
  if (typeof context !== "string" || !context) {
    return {};
  }
  const data = base64Decode(context);
  try {
    return JSON.parse(data);
  } catch {
  }
  return {};
};
var MissingBlobsEnvironmentError = class extends Error {
  constructor(requiredProperties) {
    super(
      `The environment has not been configured to use Netlify Blobs. To use it manually, supply the following properties when creating a store: ${requiredProperties.join(
        ", "
      )}`
    );
    this.name = "MissingBlobsEnvironmentError";
  }
};
var BASE64_PREFIX = "b64;";
var METADATA_HEADER_INTERNAL = "x-amz-meta-user";
var METADATA_HEADER_EXTERNAL = "netlify-blobs-metadata";
var METADATA_MAX_SIZE = 2 * 1024;
var encodeMetadata = (metadata) => {
  if (!metadata) {
    return null;
  }
  const encodedObject = base64Encode(JSON.stringify(metadata));
  const payload = `b64;${encodedObject}`;
  if (METADATA_HEADER_EXTERNAL.length + payload.length > METADATA_MAX_SIZE) {
    throw new Error("Metadata object exceeds the maximum size");
  }
  return payload;
};
var decodeMetadata = (header) => {
  if (!header?.startsWith(BASE64_PREFIX)) {
    return {};
  }
  const encodedData = header.slice(BASE64_PREFIX.length);
  const decodedData = base64Decode(encodedData);
  const metadata = JSON.parse(decodedData);
  return metadata;
};
var getMetadataFromResponse = (response) => {
  if (!response.headers) {
    return {};
  }
  const value = response.headers.get(METADATA_HEADER_EXTERNAL) || response.headers.get(METADATA_HEADER_INTERNAL);
  try {
    return decodeMetadata(value);
  } catch {
    throw new Error(
      "An internal error occurred while trying to retrieve the metadata for an entry. Please try updating to the latest version of the Netlify Blobs client."
    );
  }
};
var NF_ERROR = "x-nf-error";
var NF_REQUEST_ID = "x-nf-request-id";
var DEPLOY_STORE_PREFIX = "deploy:";
var SITE_STORE_PREFIX = "site:";
var isDeniedWrite = (res, { method, storeName }) => (res.status === 401 || res.status === 403) && (method === "put" || method === "delete") && storeName !== void 0 && !storeName.startsWith(DEPLOY_STORE_PREFIX);
var blobsErrorMessage = (res, context, responseBody) => {
  let details = res.headers.get(NF_ERROR) || `${res.status} status code`;
  if (res.headers.has(NF_REQUEST_ID)) {
    details += `, ID: ${res.headers.get(NF_REQUEST_ID)}`;
  }
  if (isDeniedWrite(res, context)) {
    const storeName = context.storeName?.startsWith(SITE_STORE_PREFIX) ? context.storeName.slice(SITE_STORE_PREFIX.length) : context.storeName;
    const summary = `Netlify Blobs could not write to store '${storeName}' (${details}).`;
    if (context.edgeAccess) {
      return summary;
    }
    return `${summary} Builds and build plugins can only write to deploy-specific stores: use 'getDeployStore' instead of 'getStore', or pass a 'token' with write access to the store. If this code is not running in a build, check that the token and site ID are valid. See https://docs.netlify.com/build/data-and-storage/netlify-blobs/#deploy-specific-stores`;
  }
  let message = `Netlify Blobs has generated an internal error (${details})`;
  if (!res.headers.get(NF_ERROR) && responseBody) {
    message += `: ${responseBody}`;
  }
  return message;
};
var BlobsInternalError = class extends Error {
  constructor(res, context = {}, responseBody) {
    super(blobsErrorMessage(res, context, responseBody));
    this.name = "BlobsInternalError";
    this.status = res.status;
    this.responseBody = responseBody;
  }
};
var createBlobsInternalError = async (res, context = {}) => {
  const responseBody = await res.clone().text().catch(() => void 0);
  return new BlobsInternalError(res, context, responseBody);
};
var discardBody = async (res) => {
  await res.body?.cancel().catch(() => {
  });
};
var collectIterator = async (iterator) => {
  const result = [];
  for await (const item of iterator) {
    result.push(item);
  }
  return result;
};
function withSpan(span, name, fn) {
  if (span) return fn(span);
  return withActiveSpan(getTracer(), name, (span2) => {
    return fn(span2);
  });
}
var BlobsConsistencyError = class extends Error {
  constructor() {
    super(
      `Netlify Blobs has failed to perform a read using strong consistency because the environment has not been configured with a 'uncachedEdgeURL' property`
    );
    this.name = "BlobsConsistencyError";
  }
};
var REGION_AUTO = "auto";
var regions = {
  "us-east-1": true,
  "us-east-2": true,
  "eu-central-1": true,
  "ap-southeast-1": true,
  "ap-southeast-2": true
};
var isValidRegion = (input) => Object.keys(regions).includes(input);
var InvalidBlobsRegionError = class extends Error {
  constructor(region) {
    super(
      `${region} is not a supported Netlify Blobs region. Supported values are: ${Object.keys(regions).join(", ")}.`
    );
    this.name = "InvalidBlobsRegionError";
  }
};
var DEFAULT_RETRY_DELAY = getEnvironment().get("NODE_ENV") === "test" ? 1 : 5e3;
var MIN_RETRY_DELAY = 1e3;
var MAX_RETRY = 5;
var RATE_LIMIT_HEADER = "X-RateLimit-Reset";
var fetchAndRetry = async (fetch, url, options, attemptsLeft = MAX_RETRY, getRetryUrl) => {
  try {
    const res = await fetch(url, options);
    const isRetryable = res.status === 429 || res.status >= 500 || getRetryUrl !== void 0 && res.status === 403;
    if (attemptsLeft > 0 && isRetryable) {
      await discardBody(res);
      const delay = getDelay(res.headers.get(RATE_LIMIT_HEADER));
      await sleep(delay);
      const retryUrl = getRetryUrl ? await getRetryUrl() : url;
      return fetchAndRetry(fetch, retryUrl, options, attemptsLeft - 1, getRetryUrl);
    }
    return res;
  } catch (error) {
    if (attemptsLeft === 0) {
      throw error;
    }
    const delay = getDelay();
    await sleep(delay);
    const retryUrl = getRetryUrl ? await getRetryUrl() : url;
    return fetchAndRetry(fetch, retryUrl, options, attemptsLeft - 1, getRetryUrl);
  }
};
var getDelay = (rateLimitReset) => {
  if (!rateLimitReset) {
    return DEFAULT_RETRY_DELAY;
  }
  return Math.max(Number(rateLimitReset) * 1e3 - Date.now(), MIN_RETRY_DELAY);
};
var sleep = (ms) => new Promise((resolve) => {
  setTimeout(resolve, ms);
});
var SIGNED_URL_ACCEPT_HEADER = "application/json;type=signed-url";
var Client = class {
  /**
   * Whether requests reach Blobs through the edge rather than the API. Only
   * runtime environments are given an edge URL.
   */
  get edgeAccess() {
    return this.edgeURL !== void 0;
  }
  constructor({ apiURL, consistency, edgeURL, fetch, region, siteID, token, uncachedEdgeURL }) {
    this.apiURL = apiURL;
    this.consistency = consistency ?? "eventual";
    this.edgeURL = edgeURL;
    this.fetch = fetch ?? globalThis.fetch;
    this.region = region;
    this.siteID = siteID;
    this.token = token;
    this.uncachedEdgeURL = uncachedEdgeURL;
    if (!this.fetch) {
      throw new Error(
        "Netlify Blobs could not find a `fetch` client in the global scope. You can either update your runtime to a version that includes `fetch` (like Node.js 18.0.0 or above), or you can supply your own implementation using the `fetch` property."
      );
    }
  }
  async getFinalRequest({
    consistency: opConsistency,
    key,
    metadata,
    method,
    parameters = {},
    storeName
  }) {
    const encodedMetadata = encodeMetadata(metadata);
    const consistency = opConsistency ?? this.consistency;
    let urlPath = `/${this.siteID}`;
    if (storeName) {
      urlPath += `/${storeName}`;
    }
    if (key) {
      urlPath += `/${key}`;
    }
    if (this.edgeURL) {
      if (consistency === "strong" && !this.uncachedEdgeURL) {
        throw new BlobsConsistencyError();
      }
      const headers = {
        authorization: `Bearer ${this.token}`
      };
      if (encodedMetadata) {
        headers[METADATA_HEADER_INTERNAL] = encodedMetadata;
      }
      if (this.region) {
        urlPath = `/region:${this.region}${urlPath}`;
      }
      const url2 = new URL(urlPath, consistency === "strong" ? this.uncachedEdgeURL : this.edgeURL);
      for (const key2 in parameters) {
        url2.searchParams.set(key2, parameters[key2]);
      }
      return {
        headers,
        url: url2.toString()
      };
    }
    const apiHeaders = { authorization: `Bearer ${this.token}` };
    const url = new URL(`/api/v1/blobs${urlPath}`, this.apiURL ?? "https://api.netlify.com");
    for (const key2 in parameters) {
      url.searchParams.set(key2, parameters[key2]);
    }
    if (this.region) {
      url.searchParams.set("region", this.region);
    }
    if (storeName === void 0 || key === void 0) {
      return {
        headers: apiHeaders,
        url: url.toString()
      };
    }
    if (encodedMetadata) {
      apiHeaders[METADATA_HEADER_EXTERNAL] = encodedMetadata;
    }
    if (method === "head" || method === "delete") {
      return {
        headers: apiHeaders,
        url: url.toString()
      };
    }
    const res = await this.fetch(url.toString(), {
      headers: { ...apiHeaders, accept: SIGNED_URL_ACCEPT_HEADER },
      method
    });
    if (res.status !== 200) {
      throw await createBlobsInternalError(res, { edgeAccess: this.edgeAccess, method, storeName });
    }
    const { url: signedURL } = await res.json();
    const userHeaders = encodedMetadata ? { [METADATA_HEADER_INTERNAL]: encodedMetadata } : void 0;
    return {
      headers: userHeaders,
      url: signedURL
    };
  }
  async makeRequest({
    body,
    conditions = {},
    consistency,
    headers: extraHeaders,
    key,
    metadata,
    method,
    parameters,
    storeName
  }) {
    const { headers: baseHeaders = {}, url } = await this.getFinalRequest({
      consistency,
      key,
      metadata,
      method,
      parameters,
      storeName
    });
    const headers = {
      ...baseHeaders,
      ...extraHeaders
    };
    if (method === "put") {
      headers["cache-control"] = "max-age=0, stale-while-revalidate=60";
    }
    if ("onlyIfMatch" in conditions && conditions.onlyIfMatch) {
      headers["if-match"] = conditions.onlyIfMatch;
    } else if ("onlyIfNew" in conditions && conditions.onlyIfNew) {
      headers["if-none-match"] = "*";
    }
    const options = {
      body,
      headers,
      method
    };
    if (body instanceof ReadableStream) {
      options.duplex = "half";
    }
    const usesSignedUrl = !this.edgeURL && key !== void 0 && storeName !== void 0 && method !== "head" && method !== "delete";
    let getRetryUrl;
    if (usesSignedUrl) {
      getRetryUrl = async () => {
        const finalRequest = await this.getFinalRequest({ consistency, key, metadata, method, parameters, storeName });
        return finalRequest.url;
      };
    }
    return fetchAndRetry(this.fetch, url, options, void 0, getRetryUrl);
  }
};
var getClientOptions = (options, contextOverride) => {
  const context = contextOverride ?? getEnvironmentContext();
  const siteID = context.siteID ?? options.siteID;
  const token = context.token ?? options.token;
  if (!siteID || !token) {
    throw new MissingBlobsEnvironmentError(["siteID", "token"]);
  }
  if (options.region !== void 0 && !isValidRegion(options.region)) {
    throw new InvalidBlobsRegionError(options.region);
  }
  const clientOptions = {
    apiURL: context.apiURL ?? options.apiURL,
    consistency: options.consistency,
    edgeURL: context.edgeURL ?? options.edgeURL,
    fetch: options.fetch,
    region: options.region,
    siteID,
    token,
    uncachedEdgeURL: context.uncachedEdgeURL ?? options.uncachedEdgeURL
  };
  return clientOptions;
};

// ../../../tmp/nl/node_modules/@netlify/blobs/dist/main.js
var LEGACY_STORE_INTERNAL_PREFIX = "netlify-internal/legacy-namespace/";
var STATUS_OK = 200;
var STATUS_PRE_CONDITION_FAILED = 412;
var STATUS_CONFLICT = 409;
var Store = class _Store {
  constructor(options) {
    this.client = options.client;
    if ("deployID" in options) {
      _Store.validateDeployID(options.deployID);
      let name = DEPLOY_STORE_PREFIX + options.deployID;
      if (options.name) {
        name += `:${options.name}`;
      }
      this.name = name;
    } else if (options.name.startsWith(LEGACY_STORE_INTERNAL_PREFIX)) {
      const storeName = options.name.slice(LEGACY_STORE_INTERNAL_PREFIX.length);
      _Store.validateStoreName(storeName);
      this.name = storeName;
    } else {
      _Store.validateStoreName(options.name);
      this.name = SITE_STORE_PREFIX + options.name;
    }
  }
  async delete(key) {
    const res = await this.client.makeRequest({ key, method: "delete", storeName: this.name });
    await discardBody(res);
    if (![200, 204, 404].includes(res.status)) {
      throw new BlobsInternalError(res, {
        edgeAccess: this.client.edgeAccess,
        method: "delete",
        storeName: this.name
      });
    }
  }
  async deleteAll() {
    let totalDeletedBlobs = 0;
    let hasMore = true;
    while (hasMore) {
      const res = await this.client.makeRequest({ method: "delete", storeName: this.name });
      if (res.status !== 200) {
        await discardBody(res);
        throw new BlobsInternalError(res, {
          edgeAccess: this.client.edgeAccess,
          method: "delete",
          storeName: this.name
        });
      }
      const data = await res.json();
      if (typeof data.blobs_deleted !== "number") {
        throw new BlobsInternalError(res);
      }
      totalDeletedBlobs += data.blobs_deleted;
      hasMore = typeof data.has_more === "boolean" && data.has_more;
    }
    return {
      deletedBlobs: totalDeletedBlobs
    };
  }
  async get(key, options) {
    return withSpan(options?.span, "blobs.get", async (span) => {
      const { consistency, type } = options ?? {};
      span?.setAttributes({
        "blobs.store": this.name,
        "blobs.key": key,
        "blobs.type": type,
        "blobs.method": "GET",
        "blobs.consistency": consistency
      });
      const res = await this.client.makeRequest({
        consistency,
        key,
        method: "get",
        storeName: this.name
      });
      span?.setAttributes({
        "blobs.response.body.size": res.headers.get("content-length") ?? void 0,
        "blobs.response.status": res.status
      });
      if (res.status === 404) {
        await discardBody(res);
        return null;
      }
      if (res.status !== 200) {
        await discardBody(res);
        throw new BlobsInternalError(res);
      }
      if (type === void 0 || type === "text") {
        return res.text();
      }
      if (type === "arrayBuffer") {
        return res.arrayBuffer();
      }
      if (type === "blob") {
        return res.blob();
      }
      if (type === "json") {
        return res.json();
      }
      if (type === "stream") {
        return res.body;
      }
      await discardBody(res);
      throw new BlobsInternalError(res);
    });
  }
  async getMetadata(key, options = {}) {
    return withSpan(options?.span, "blobs.getMetadata", async (span) => {
      span?.setAttributes({
        "blobs.store": this.name,
        "blobs.key": key,
        "blobs.method": "HEAD",
        "blobs.consistency": options.consistency
      });
      const res = await this.client.makeRequest({
        consistency: options.consistency,
        key,
        method: "head",
        storeName: this.name
      });
      span?.setAttributes({
        "blobs.response.status": res.status
      });
      if (res.status === 404) {
        return null;
      }
      if (res.status !== 200 && res.status !== 304) {
        throw new BlobsInternalError(res);
      }
      const etag = res?.headers.get("etag") ?? void 0;
      const metadata = getMetadataFromResponse(res);
      const result = {
        etag,
        metadata
      };
      return result;
    });
  }
  async getWithMetadata(key, options) {
    return withSpan(options?.span, "blobs.getWithMetadata", async (span) => {
      const { consistency, etag: requestETag, type } = options ?? {};
      const headers = requestETag ? { "if-none-match": requestETag } : void 0;
      span?.setAttributes({
        "blobs.store": this.name,
        "blobs.key": key,
        "blobs.method": "GET",
        "blobs.consistency": options?.consistency,
        "blobs.type": type,
        "blobs.request.etag": requestETag
      });
      const res = await this.client.makeRequest({
        consistency,
        headers,
        key,
        method: "get",
        storeName: this.name
      });
      const responseETag = res?.headers.get("etag") ?? void 0;
      span?.setAttributes({
        "blobs.response.body.size": res.headers.get("content-length") ?? void 0,
        "blobs.response.etag": responseETag,
        "blobs.response.status": res.status
      });
      if (res.status === 404) {
        await discardBody(res);
        return null;
      }
      if (res.status !== 200 && res.status !== 304) {
        await discardBody(res);
        throw new BlobsInternalError(res);
      }
      const metadata = getMetadataFromResponse(res);
      const result = {
        etag: responseETag,
        metadata
      };
      if (res.status === 304 && requestETag) {
        return { data: null, ...result };
      }
      if (type === void 0 || type === "text") {
        return { data: await res.text(), ...result };
      }
      if (type === "arrayBuffer") {
        return { data: await res.arrayBuffer(), ...result };
      }
      if (type === "blob") {
        return { data: await res.blob(), ...result };
      }
      if (type === "json") {
        return { data: await res.json(), ...result };
      }
      if (type === "stream") {
        return { data: res.body, ...result };
      }
      await discardBody(res);
      throw new Error(`Invalid 'type' property: ${type}. Expected: arrayBuffer, blob, json, stream, or text.`);
    });
  }
  list(options = {}) {
    return withSpan(options.span, "blobs.list", (span) => {
      span?.setAttributes({
        "blobs.store": this.name,
        "blobs.method": "GET",
        "blobs.list.paginate": options.paginate ?? false
      });
      const iterator = this.getListIterator(options);
      if (options.paginate) {
        return iterator;
      }
      return collectIterator(iterator).then(
        (items) => items.reduce(
          (acc, item) => ({
            blobs: [...acc.blobs, ...item.blobs],
            directories: [...acc.directories, ...item.directories]
          }),
          { blobs: [], directories: [] }
        )
      );
    });
  }
  async set(key, data, options = {}) {
    return withSpan(options.span, "blobs.set", async (span) => {
      span?.setAttributes({
        "blobs.store": this.name,
        "blobs.key": key,
        "blobs.method": "PUT",
        "blobs.data.size": typeof data == "string" ? data.length : data instanceof Blob ? data.size : data.byteLength,
        "blobs.data.type": typeof data == "string" ? "string" : data instanceof Blob ? "blob" : "arrayBuffer",
        "blobs.atomic": Boolean(options.onlyIfMatch ?? options.onlyIfNew)
      });
      _Store.validateKey(key);
      const conditions = _Store.getConditions(options);
      const res = await this.client.makeRequest({
        conditions,
        body: data,
        key,
        metadata: options.metadata,
        method: "put",
        storeName: this.name
      });
      const etag = res.headers.get("etag") ?? "";
      span?.setAttributes({
        "blobs.response.etag": etag,
        "blobs.response.status": res.status
      });
      if (conditions) {
        if (res.status === STATUS_PRE_CONDITION_FAILED || res.status === STATUS_CONFLICT) {
          await discardBody(res);
          return { modified: false };
        }
        if (res.ok) {
          await discardBody(res);
          return { etag, modified: true };
        }
        throw await createBlobsInternalError(res, {
          edgeAccess: this.client.edgeAccess,
          method: "put",
          storeName: this.name
        });
      }
      if (res.status === STATUS_OK) {
        await discardBody(res);
        return {
          etag,
          modified: true
        };
      }
      throw await createBlobsInternalError(res, {
        edgeAccess: this.client.edgeAccess,
        method: "put",
        storeName: this.name
      });
    });
  }
  async setJSON(key, data, options = {}) {
    return withSpan(options.span, "blobs.setJSON", async (span) => {
      span?.setAttributes({
        "blobs.store": this.name,
        "blobs.key": key,
        "blobs.method": "PUT",
        "blobs.data.type": "json",
        "blobs.atomic": Boolean(options.onlyIfMatch ?? options.onlyIfNew)
      });
      _Store.validateKey(key);
      const conditions = _Store.getConditions(options);
      const payload = JSON.stringify(data);
      const headers = {
        "content-type": "application/json"
      };
      const res = await this.client.makeRequest({
        conditions,
        body: payload,
        headers,
        key,
        metadata: options.metadata,
        method: "put",
        storeName: this.name
      });
      const etag = res.headers.get("etag") ?? "";
      span?.setAttributes({
        "blobs.response.etag": etag,
        "blobs.response.status": res.status
      });
      if (conditions) {
        if (res.status === STATUS_PRE_CONDITION_FAILED || res.status === STATUS_CONFLICT) {
          await discardBody(res);
          return { modified: false };
        }
        if (res.ok) {
          await discardBody(res);
          return { etag, modified: true };
        }
        throw await createBlobsInternalError(res, {
          edgeAccess: this.client.edgeAccess,
          method: "put",
          storeName: this.name
        });
      }
      if (res.status === STATUS_OK) {
        await discardBody(res);
        return {
          etag,
          modified: true
        };
      }
      throw await createBlobsInternalError(res, {
        edgeAccess: this.client.edgeAccess,
        method: "put",
        storeName: this.name
      });
    });
  }
  static formatListResultBlob(result) {
    if (!result.key) {
      return null;
    }
    return {
      etag: result.etag,
      key: result.key
    };
  }
  static getConditions(options) {
    if ("onlyIfMatch" in options && "onlyIfNew" in options) {
      throw new Error(
        `The 'onlyIfMatch' and 'onlyIfNew' options are mutually exclusive. Using 'onlyIfMatch' will make the write succeed only if there is an entry for the key with the given content, while 'onlyIfNew' will make the write succeed only if there is no entry for the key.`
      );
    }
    if ("onlyIfMatch" in options && options.onlyIfMatch) {
      if (typeof options.onlyIfMatch !== "string") {
        throw new Error(`The 'onlyIfMatch' property expects a string representing an ETag.`);
      }
      return {
        onlyIfMatch: options.onlyIfMatch
      };
    }
    if ("onlyIfNew" in options && options.onlyIfNew) {
      if (typeof options.onlyIfNew !== "boolean") {
        throw new Error(
          `The 'onlyIfNew' property expects a boolean indicating whether the write should fail if an entry for the key already exists.`
        );
      }
      return {
        onlyIfNew: true
      };
    }
  }
  static validateKey(key) {
    if (key === "") {
      throw new Error("Blob key must not be empty.");
    }
    if (key.startsWith("/") || key.startsWith("%2F")) {
      throw new Error("Blob key must not start with forward slash (/).");
    }
    if (new TextEncoder().encode(key).length > 600) {
      throw new Error(
        "Blob key must be a sequence of Unicode characters whose UTF-8 encoding is at most 600 bytes long."
      );
    }
  }
  static validateDeployID(deployID) {
    if (!/^\w{1,24}$/.test(deployID)) {
      throw new Error(`'${deployID}' is not a valid Netlify deploy ID.`);
    }
  }
  static validateStoreName(name) {
    if (name.includes("/") || name.includes("%2F")) {
      throw new Error("Store name must not contain forward slashes (/).");
    }
    if (new TextEncoder().encode(name).length > 64) {
      throw new Error(
        "Store name must be a sequence of Unicode characters whose UTF-8 encoding is at most 64 bytes long."
      );
    }
  }
  getListIterator(options) {
    const { client, name: storeName } = this;
    const parameters = {};
    if (options?.prefix) {
      parameters.prefix = options.prefix;
    }
    if (options?.directories) {
      parameters.directories = "true";
    }
    return {
      [Symbol.asyncIterator]() {
        let currentCursor = null;
        let done = false;
        return {
          async next() {
            return withSpan(options?.span, "blobs.list.next", async (span) => {
              span?.setAttributes({
                "blobs.store": storeName,
                "blobs.method": "GET",
                "blobs.list.paginate": options?.paginate ?? false,
                "blobs.list.done": done,
                "blobs.list.cursor": currentCursor ?? void 0
              });
              if (done) {
                return { done: true, value: void 0 };
              }
              const nextParameters = { ...parameters };
              if (currentCursor !== null) {
                nextParameters.cursor = currentCursor;
              }
              const res = await client.makeRequest({
                method: "get",
                parameters: nextParameters,
                storeName
              });
              span?.setAttributes({
                "blobs.response.status": res.status
              });
              let blobs = [];
              let directories = [];
              if (![200, 204, 404].includes(res.status)) {
                await discardBody(res);
                throw new BlobsInternalError(res);
              }
              if (res.status === 404) {
                await discardBody(res);
                done = true;
              } else {
                const page = await res.json();
                if (page.next_cursor) {
                  currentCursor = page.next_cursor;
                } else {
                  done = true;
                }
                blobs = (page.blobs ?? []).map(_Store.formatListResultBlob).filter(Boolean);
                directories = page.directories ?? [];
              }
              return {
                done: false,
                value: {
                  blobs,
                  directories
                }
              };
            });
          }
        };
      }
    };
  }
};
var getDeployStoreRegion = (clientOptions, context) => {
  if (clientOptions.region) {
    return clientOptions.region;
  }
  if (clientOptions.edgeURL || clientOptions.uncachedEdgeURL) {
    if (!context.primaryRegion) {
      throw new Error(
        "When accessing a deploy store, the Netlify Blobs client needs to be configured with a region, and one was not found in the environment. To manually set the region, set the `region` property in the store options. If you are using the Netlify CLI, you may have an outdated version; run `npm install -g netlify-cli@latest` to update and try again."
      );
    }
    return context.primaryRegion;
  }
  return REGION_AUTO;
};
var getStore = (input, options) => {
  if (typeof input === "string") {
    const contextOverride = options?.siteID && options?.token ? { siteID: options?.siteID, token: options?.token } : void 0;
    const clientOptions = getClientOptions(options ?? {}, contextOverride);
    const client = new Client(clientOptions);
    return new Store({ client, name: input });
  }
  if (typeof input?.name === "string") {
    const { name } = input;
    const contextOverride = input?.siteID && input?.token ? { siteID: input?.siteID, token: input?.token } : void 0;
    const clientOptions = getClientOptions(input, contextOverride);
    if (!name) {
      throw new MissingBlobsEnvironmentError(["name"]);
    }
    const client = new Client(clientOptions);
    return new Store({ client, name });
  }
  if (typeof input?.deployID === "string") {
    const context = getEnvironmentContext();
    const clientOptions = getClientOptions(input, context);
    const { deployID } = input;
    if (!deployID) {
      throw new MissingBlobsEnvironmentError(["deployID"]);
    }
    clientOptions.region = getDeployStoreRegion(clientOptions, context);
    const client = new Client(clientOptions);
    return new Store({ client, deployID });
  }
  throw new Error(
    "The `getStore` method requires the name of the store as a string or as the `name` property of an options object"
  );
};

// src/api.mjs
import { createHmac, createHash, randomBytes, scryptSync, timingSafeEqual, randomInt } from "node:crypto";
import { isDeepStrictEqual as same } from "node:util";
var SETUP = "dbdd4b866cccad90f58a134077c3ac6b3738db7337fe4feba933f80dbfd3ed73";
var T0 = ["NVCB", "\u0110A06", "NN\u0110TKD c\xF3 \u0111i\u1EC1u ki\u1EC7n", "VKVLN"];
var Err = class extends Error {
  constructor(code2, msg) {
    super(msg);
    this.code = code2;
  }
};
var store = () => getStore({ name: "nhac-viec", consistency: "strong" });
var memo = { etag: null, data: null };
async function load() {
  const c = memo, r = await store().getWithMetadata("db", { type: "json", ...c.etag ? { etag: c.etag } : {} });
  if (!r) {
    memo = { etag: null, data: null };
    return { etag: null, data: { members: {}, tasks: {}, topics: T0.map((name) => ({ name, lead: "" })) } };
  }
  const n = r.data ? { etag: r.etag, data: r.data } : c;
  memo = n;
  return { etag: n.etag, data: structuredClone(n.data) };
}
async function tx(f) {
  for (let i = 0; i < 20; i++) {
    const { etag, data } = await load(), old = JSON.stringify(data), out = await f(data);
    if (JSON.stringify(data) === old) return { out, etag, prev: etag, data };
    const day = new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10), bk = etag && data.bk !== day;
    if (bk) data.bk = day;
    const r = await store().setJSON("db", data, etag ? { onlyIfMatch: etag } : { onlyIfNew: true });
    if (r.modified) {
      memo = r.etag ? { etag: r.etag, data: structuredClone(data) } : { etag: null, data: null };
      if (bk) await backup(day, old);
      return { out, etag: r.etag || "", prev: etag, data };
    }
    memo = { etag: null, data: null };
    await new Promise((r2) => setTimeout(r2, 30 + Math.random() * 100 * Math.min(i + 1, 5)));
  }
  throw new Err(503, "M\xE1y ch\u1EE7 \u0111ang b\u1EADn, h\xE3y th\u1EED l\u1EA1i.");
}
async function backup(day, old) {
  try {
    const s = store();
    await s.set("sao-luu/" + day, old);
    const l = (await s.list({ prefix: "sao-luu/" })).blobs.map((b) => b.key).sort();
    for (const k of l.slice(0, -14)) await s.delete(k);
  } catch (e) {
    console.error("sao l\u01B0u", e);
  }
}
var S = (x, n) => String(x ?? "").slice(0, n);
var clamp = (x, a, b, d) => Number.isFinite(+x) ? Math.min(b, Math.max(a, Math.round(+x))) : d;
var ID = (x) => {
  x = String(x || "");
  if (!/^[A-Za-z0-9_-]{1,60}$/.test(x) || x === "__proto__") throw new Err(400, "M\xE3 kh\xF4ng h\u1EE3p l\u1EC7.");
  return x;
};
var hash = (pw, salt = randomBytes(16).toString("hex")) => ({ salt, hash: scryptSync(pw, salt, 32).toString("hex") });
var eq = (a, b) => {
  a = Buffer.from(a);
  b = Buffer.from(b);
  return a.length === b.length && timingSafeEqual(a, b);
};
var pwOK = (x) => {
  if (typeof x !== "string" || x.length < 8 || x.length > 200) throw new Err(400, "M\u1EADt kh\u1EA9u c\u1EA7n \xEDt nh\u1EA5t 8 k\xFD t\u1EF1.");
  return x;
};
var plain = (n) => n.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 30) || "canbo";
var code = (n) => Array.from({ length: n }, () => "abcdefghjkmnpqrstuvwxyz23456789"[randomInt(31)]).join("");
var sign = (d, p) => createHmac("sha256", d.secret).update(p).digest("base64url");
var cookie = (d, id, https) => {
  const p = Buffer.from(JSON.stringify([id, d.members[id].tv || 0, Date.now() + 30 * 864e5])).toString("base64url");
  return ck(p + "." + sign(d, p), 2592e3, https);
};
var ck = (v, age, https) => `nv=${v}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${https ? "; Secure" : ""}`;
function who(req, d) {
  const m = /(?:^|; )nv=([\w-]+)\.([\w-]+)/.exec(req.headers.get("cookie") || "");
  if (!m || !d.secret || !eq(sign(d, m[1]), m[2])) return null;
  const [id, tv, exp] = JSON.parse(Buffer.from(m[1], "base64url"));
  const u = d.members[id];
  return u && u.active && u.hash && (u.tv || 0) === tv && exp > Date.now() ? { ...u, id } : null;
}
var need = (req, d, admin) => {
  const u = who(req, d);
  if (!u) throw new Err(401, "H\xE3y \u0111\u0103ng nh\u1EADp l\u1EA1i.");
  if (u.must) throw new Err(403, "H\xE3y \u0111\u1EB7t m\u1EADt kh\u1EA9u m\u1EDBi.");
  if (admin && u.role !== "admin") throw new Err(403, "Ch\u1EC9 qu\u1EA3n l\xFD \u0111\u01B0\u1EE3c l\xE0m vi\u1EC7c n\xE0y.");
  return u;
};
var mine = (t, id) => t.lead === id || t.team.includes(id);
function view(d, u) {
  const a = u.role === "admin", tasks = Object.entries(d.tasks).filter(([, t]) => a || mine(t, u.id)).map(([id, t]) => ({ ...t, id }));
  return { me: { id: u.id, name: u.name, role: u.role, must: !!u.must }, ...u.must ? {} : { tasks, topics: d.topics, people: Object.entries(d.members).map(([id, m]) => ({ id, name: m.name, unit: m.unit, ...m.active ? {} : { off: true }, ...a ? { role: m.role, login: m.login || "", uid: m.hash ? "1" : "" } : {} })) } };
}
function clean(t) {
  if (!/^\d{4}-\d\d-\d\d$/.test(t.due)) throw new Err(400, "Th\u1EDDi h\u1EA1n kh\xF4ng h\u1EE3p l\u1EC7.");
  const title = S(t.title, 300).trim();
  if (!title) throw new Err(400, "Thi\u1EBFu n\u1ED9i dung.");
  const lead = t.lead ? ID(t.lead) : "";
  return { title, unit: S(t.unit, 120), topic: S(t.topic, 80), due: t.due, remind: clamp(t.remind, 0, 60, 3), lead, team: [...new Set((Array.isArray(t.team) ? t.team : []).map(ID))].filter((x) => x !== lead).slice(0, 100), pct: clamp(t.pct, 0, 100, 0), done: !!t.done, result: S(t.result, 1e3), note: S(t.note, 1e3), no: clamp(t.no, 0, 1e9, 0), log: t.log };
}
function setTask(d, u, { id, base, doc }) {
  ID(id);
  const cur = d.tasks[id], a = u.role === "admin";
  if (!cur && (base || !a)) throw new Err(base ? 410 : 403, base ? "Vi\u1EC7c n\xE0y v\u1EEBa b\u1ECB x\xF3a." : "Ch\u1EC9 qu\u1EA3n l\xFD \u0111\u01B0\u1EE3c giao vi\u1EC7c.");
  if (cur && !a && !mine(cur, u.id)) throw new Err(403, "Vi\u1EC7c n\xE0y kh\xF4ng giao cho b\u1EA1n.");
  const t = { ...cur }, B = base || {}, old = new Set((Array.isArray(B.log) ? B.log : []).map((l) => l?.at + "|" + l?.text));
  for (const k of a ? ["title", "unit", "topic", "due", "remind", "lead", "team", "pct", "done", "result", "note", "no"] : ["pct", "done", "result", "note"]) if (k in doc && (!cur || !same(doc[k], B[k]))) t[k] = doc[k];
  const add = (Array.isArray(doc.log) ? doc.log : []).filter((l) => !old.has(l?.at + "|" + l?.text)).slice(-10).map((l, i) => ({ at: Date.now() + i, by: cur || !l.by ? u.id : ID(l.by), text: S(l?.text, 2e3) }));
  t.log = [...cur?.log || [], ...add].slice(-60);
  d.tasks[id] = clean(t);
  return { ...d.tasks[id], id };
}
var keepAdmin = (d) => {
  if (!Object.values(d.members).some((m) => m.active && m.role === "admin" && m.hash)) throw new Err(400, "Ph\u1EA3i c\xF2n \xEDt nh\u1EA5t m\u1ED9t qu\u1EA3n l\xFD.");
};
function setPeople(d, u, { base, list }) {
  const b = Object.fromEntries((base || []).map((p) => [p.id, p]));
  if (!Array.isArray(list) || list.length > 1e3) throw new Err(400, "Danh s\xE1ch kh\xF4ng h\u1EE3p l\u1EC7.");
  for (const p of list) {
    const id = ID(p.id), m = d.members[id], o = b[id] || {};
    if (!m) {
      if (!b[id]) d.members[id] = { name: S(p.name, 80), unit: S(p.unit, 60), role: p.role === "admin" ? "admin" : "member", active: !p.off, tv: 0 };
      continue;
    }
    if (p.name !== o.name) m.name = S(p.name, 80) || m.name;
    if (p.unit !== o.unit) m.unit = S(p.unit, 60);
    if (id === u.id) continue;
    if ((p.role || "member") !== (o.role || "member")) m.role = p.role === "admin" ? "admin" : "member";
    if (!!p.off !== !!o.off) {
      m.active = !p.off;
      m.tv = (m.tv || 0) + 1;
    }
  }
  keepAdmin(d);
}
function setTopics(d, { base, list }) {
  if (!Array.isArray(list) || list.length > 200) throw new Err(400, "Danh s\xE1ch kh\xF4ng h\u1EE3p l\u1EC7.");
  const c = (x) => ({ name: S(x.name, 80), lead: x.lead ? ID(x.lead) : "" }), B = Object.fromEntries((base || []).map((x) => [x.name, x.lead || ""])), N = new Set(list.map((x) => x.name)), C = Object.fromEntries(d.topics.map((x) => [x.name, x]));
  d.topics = [...list.map(c).filter((x) => C[x.name] || !(x.name in B)).map((x) => C[x.name] && B[x.name] === x.lead ? C[x.name] : x), ...d.topics.filter((x) => !N.has(x.name) && !(x.name in B))];
}
async function guard(k, f) {
  const s = store(), key = "dem/" + createHash("sha256").update(k).digest("hex").slice(0, 32), c = await s.get(key, { type: "json" }), now = Date.now(), n = c && now - c.at < 6e5 ? c.n : 0;
  if (n >= 8) throw new Err(429, "Th\u1EED sai qu\xE1 nhi\u1EC1u l\u1EA7n. H\xE3y ch\u1EDD 10 ph\xFAt.");
  const r = f();
  if (r) {
    if (c) await s.delete(key);
    return r;
  }
  await s.setJSON(key, { n: n + 1, at: now });
  return null;
}
var OPS = {
  async setup({ code: c, login, name, pw }, req, https) {
    login = S(login, 60).trim().toLowerCase();
    if (!/^[a-z0-9._@-]{3,60}$/.test(login)) throw new Err(400, "T\xEAn \u0111\u0103ng nh\u1EADp ch\u1EC9 g\u1ED3m ch\u1EEF kh\xF4ng d\u1EA5u, s\u1ED1, d\u1EA5u ch\u1EA5m, \xEDt nh\u1EA5t 3 k\xFD t\u1EF1.");
    pwOK(pw);
    if (!await guard("cai-dat", () => eq(createHash("sha256").update(S(c, 100).toLowerCase().replace(/[^a-z0-9]/g, "")).digest("hex"), SETUP))) throw new Err(403, "M\xE3 c\xE0i \u0111\u1EB7t kh\xF4ng \u0111\xFAng.");
    const id = "q" + code(8), h = hash(pw), r = await tx((d) => {
      if (d.secret) throw new Err(409, "Trang \u0111\xE3 c\xF3 qu\u1EA3n l\xFD. H\xE3y \u0111\u0103ng nh\u1EADp.");
      d.secret = randomBytes(32).toString("hex");
      d.members[id] = { name: S(name, 80).trim() || "Qu\u1EA3n l\xFD", unit: "", role: "admin", active: true, login, ...h, tv: 0 };
    });
    return { body: { ok: 1 }, cookie: cookie(r.data, id, https) };
  },
  async login({ login, pw }, req, https) {
    login = S(login, 60).trim().toLowerCase();
    const { data: d } = await load(), e = Object.entries(d.members).find(([, m]) => m.login === login && m.hash);
    const ok = await guard("dn/" + login, () => {
      const h = hash(S(pw, 200), e?.[1].salt || "x").hash;
      return !!e && e[1].active && eq(h, e[1].hash);
    });
    if (!ok) throw new Err(403, "T\xEAn \u0111\u0103ng nh\u1EADp ho\u1EB7c m\u1EADt kh\u1EA9u kh\xF4ng \u0111\xFAng.");
    return { body: { ok: 1 }, cookie: cookie(d, e[0], https) };
  },
  async logout(b, req, https) {
    return { body: { ok: 1 }, cookie: ck("x", 0, https) };
  },
  async newpw({ pw }, req, https) {
    const h = hash(pwOK(pw));
    let id;
    const r = await tx((d) => {
      const u = who(req, d);
      if (!u) throw new Err(401, "H\xE3y \u0111\u0103ng nh\u1EADp l\u1EA1i.");
      id = u.id;
      const m = d.members[id];
      Object.assign(m, h, { tv: (m.tv || 0) + 1 });
      delete m.must;
    });
    return { body: { ok: 1 }, cookie: cookie(r.data, id, https) };
  },
  async task(b, req) {
    if (!b.doc || typeof b.doc !== "object") throw new Err(400, "Thi\u1EBFu n\u1ED9i dung.");
    const r = await tx((d) => setTask(d, need(req, d), b));
    return { body: { v: r.etag, prev: r.prev, task: r.out } };
  },
  async del({ id }, req) {
    const r = await tx((d) => {
      need(req, d, 1);
      delete d.tasks[ID(id)];
    });
    return { body: { v: r.etag, prev: r.prev, gone: id } };
  },
  async people(b, req) {
    await tx((d) => setPeople(d, need(req, d, 1), b));
    return { body: { ok: 1 } };
  },
  async topics(b, req) {
    await tx((d) => {
      need(req, d, 1);
      setTopics(d, b);
    });
    return { body: { ok: 1 } };
  },
  async logins({ ids }, req) {
    if (!Array.isArray(ids) || ids.length > 20) throw new Err(400, "Danh s\xE1ch kh\xF4ng h\u1EE3p l\u1EC7.");
    need(req, (await load()).data, 1);
    const mk = ids.map((i) => {
      const pw = code(8);
      return { id: ID(i), pw, h: hash(pw) };
    });
    const r = await tx((d) => {
      const u = need(req, d, 1), used = new Set(Object.values(d.members).map((m) => m.login));
      return mk.filter((x) => d.members[x.id] && x.id !== u.id).map((x) => {
        const m = d.members[x.id], b = plain(m.name);
        let l = m.login;
        for (let n = 1; !l; n++) {
          const y = b + (n > 1 ? n : "");
          if (!used.has(y)) l = y;
        }
        used.add(l);
        Object.assign(m, x.h, { login: l, must: true, tv: (m.tv || 0) + 1 });
        return { id: x.id, name: m.name, login: l, pw: x.pw };
      });
    });
    return { body: { made: r.out } };
  }
};
var api_default = async (req) => {
  const https = new URL(req.url).protocol === "https:", H = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" };
  try {
    if (req.headers.get("x-nv") !== "1") throw new Err(403, "Kh\xF4ng h\u1EE3p l\u1EC7.");
    if (req.method === "GET") {
      const { etag, data: d } = await load();
      if (!d.secret) return Response.json({ setup: true }, { headers: H });
      const u = who(req, d);
      if (!u) return Response.json({ login: true }, { headers: H });
      if (etag && new URL(req.url).searchParams.get("v") === etag + "|" + u.id) return new Response(null, { status: 204, headers: H });
      return Response.json({ v: etag + "|" + u.id, ...view(d, u) }, { headers: H });
    }
    if (req.method !== "POST") throw new Err(405, "Kh\xF4ng h\u1EE3p l\u1EC7.");
    const txt = await req.text();
    if (txt.length > 2e6) throw new Err(413, "D\u1EEF li\u1EC7u qu\xE1 l\u1EDBn.");
    const b = JSON.parse(txt);
    if (!b || !Object.hasOwn(OPS, b.op)) throw new Err(400, "Kh\xF4ng h\u1EE3p l\u1EC7.");
    const r = await OPS[b.op](b, req, https);
    return Response.json(r.body, { headers: { ...H, ...r.cookie ? { "set-cookie": r.cookie } : {} } });
  } catch (e) {
    if (!(e instanceof Err)) console.error(e);
    return Response.json({ loi: e instanceof Err ? e.message : "M\xE1y ch\u1EE7 g\u1EB7p l\u1ED7i, h\xE3y th\u1EED l\u1EA1i." }, { status: e.code >= 400 && e.code < 600 ? e.code : 500, headers: H });
  }
};
var config = { path: "/api" };
export {
  config,
  api_default as default
};
