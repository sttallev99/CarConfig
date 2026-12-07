"""Live sync: everyone connected to the same session sees the same configuration.

Use case at a car dealer: the customer configures on their phone and the big
showroom screen (or the Unreal stream) follows in real time.
"""

from collections import defaultdict

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

router = APIRouter(tags=["live"])


class SessionHub:
    """Keeps the open WebSocket connections per session id, in memory."""

    def __init__(self) -> None:
        self.rooms: dict[str, set[WebSocket]] = defaultdict(set)
        self.last_state: dict[str, dict] = {}

    async def join(self, session_id: str, ws: WebSocket) -> None:
        await ws.accept()
        self.rooms[session_id].add(ws)
        if session_id in self.last_state:  # a late joiner gets the current state at once
            await ws.send_json(self.last_state[session_id])

    def leave(self, session_id: str, ws: WebSocket) -> None:
        self.rooms[session_id].discard(ws)
        if not self.rooms[session_id]:
            del self.rooms[session_id]
            self.last_state.pop(session_id, None)

    async def broadcast(self, session_id: str, message: dict, sender: WebSocket) -> None:
        self.last_state[session_id] = message
        for ws in list(self.rooms[session_id]):
            if ws is not sender:
                await ws.send_json(message)


hub = SessionHub()


@router.websocket("/ws/sessions/{session_id}")
async def live_session(ws: WebSocket, session_id: str):
    await hub.join(session_id, ws)
    try:
        while True:
            message = await ws.receive_json()  # e.g. {"type": "selection", "option_codes": [...]}
            await hub.broadcast(session_id, message, sender=ws)
    except WebSocketDisconnect:
        hub.leave(session_id, ws)
