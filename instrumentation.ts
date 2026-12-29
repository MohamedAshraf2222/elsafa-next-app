// أي خطأ غير متوقع على السيرفر (صفحة، Server Action، راوت) بيتبعت من هنا.
// ده اللي بيخلّي التنبيه يوصل قبل ما عميل يشتكي.
export async function onRequestError(
  err: unknown,
  request: { path?: string; method?: string },
  context: { routerKind?: string; routePath?: string; routeType?: string }
) {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { reportError } = await import("./app/lib/error-report");
  await reportError(err, {
    where: `server:${context.routeType ?? "?"}:${context.routePath ?? "?"}`,
    path: request?.path,
    note: `${request?.method ?? ""} ${context.routerKind ?? ""}`.trim(),
  });
}
