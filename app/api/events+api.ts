// 計測のイベントを受け取って記録する。記録するのはイベント名だけ。
// 本文やクエリに店舗データや位置情報が入っていても読まず、記録しない。
// 記録はサーバーのログ(EAS Hosting のログ)に1行の JSON で出し、件数はログで数える
import { RESERVE_TAP_EVENT } from '../../src/lib/analytics';
import { errorResponse } from '../../src/lib/hotpepper/client';

const KNOWN_EVENTS: readonly string[] = [RESERVE_TAP_EVENT];

function readEventName(body: unknown): string | undefined {
  if (typeof body !== 'object' || body === null) return undefined;
  const { event } = body as { event?: unknown };
  return typeof event === 'string' && KNOWN_EVENTS.includes(event) ? event : undefined;
}

export async function POST(request: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse(400, 'bad_request', '本文を JSON で送ってください');
  }

  const event = readEventName(body);
  if (!event) return errorResponse(400, 'bad_request', '知らないイベントです');

  console.log(JSON.stringify({ type: 'app_event', event }));
  return new Response(null, { status: 204 });
}
