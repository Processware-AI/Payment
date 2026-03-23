export function onRequestGet(context) {
  return Response.json({ clientKey: context.env.TOSS_CLIENT_KEY });
}
