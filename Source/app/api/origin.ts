// Next normalizes a loopback IP to localhost in Request.url.
// Match the actual local Host including its port, never a forwarded host.
export function expectedOrigin(req:Request) {
  const url = new URL(req.url)
  const host = req.headers.get("host") || ""
  if (["localhost","127.0.0.1"].includes(url.hostname) && /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host))
    return url.protocol+"//"+host
  return url.origin
}
