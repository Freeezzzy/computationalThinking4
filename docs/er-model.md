# Entity-Relationship-Modell

Die Daten liegen in Supabase (Postgres). Ein Board enthält beliebig viele Objekte, jedes Objekt gehört zu genau einem Board.

Wer sich mit Google anmeldet, bekommt ein Profil. Profile und Boards sind über `board_members` verbunden: Ein Board hat beliebig viele Mitglieder, ein Profil kann Mitglied beliebig vieler Boards sein.

```mermaid
erDiagram
  boards ||--o{ objects : "enthält"
  boards ||--o{ board_members : "hat"
  profiles ||--o{ board_members : "ist"
  profiles {
    uuid id PK "= auth.users.id"
    text email "Pflicht, eindeutig"
    text name "Pflicht"
    text avatar_url
  }
  board_members {
    text board_id PK, FK
    uuid user_id PK, FK
  }
  boards {
    text id PK
    text name "Pflicht"
    timestamptz created_at "automatisch"
  }
  objects {
    text id PK
    text board_id FK "Pflicht"
    text type "sticky-note, text oder circle"
    integer x
    integer y
    integer width
    integer height
    text text "nur bei Varianten mit Text"
    integer font_size "nur bei Varianten mit Text"
    boolean bold "nur bei Varianten mit Text"
    text color "nur bei Varianten mit Farbe"
    timestamptz created_at "automatisch"
  }
```

## Regeln

- **Board gelöscht → Objekte weg:** `objects.board_id` verweist mit `on delete cascade` auf `boards.id`.
- **Board bleibt fest:** Ein Objekt kann nicht auf ein anderes Board verschoben werden; `PATCH` ignoriert `board_id`.
- **IDs:** Das Frontend erzeugt die IDs neuer Boards und Objekte (`crypto.randomUUID()`). Das erste Board heißt „Mein erstes Board“ und hat die feste ID `mein-erstes-board`.
- **Leere Spalten:** Spalten, die eine Variante nicht nutzt (z. B. `text` bei einem Kreis), bleiben `null`.
- **Index:** Auf `objects.board_id` liegt ein Index, weil Objekte immer pro Board geladen werden.
- **Zugriff nur übers Backend:** RLS ist auf allen Tabellen an, ohne Policies. Nur das Backend kommt mit dem Secret Key an die Daten.
- **Profil beim Login:** Nach jedem Login schreibt das Backend Name und Avatar aus Google in `profiles`.
- **Mitglieder:** Wer ein Board anlegt, wird Mitglied. Weitere Mitglieder kommen per E-Mail dazu, aber nur, wenn sich diese Person schon einmal angemeldet hat.
- **Aufräumen:** Board oder Nutzer gelöscht → Mitgliedschaften weg (`on delete cascade`).

## API

Login-Pflicht haben nur `GET /boards`, `POST /boards` und `POST /boards/:id/members` (sonst `401`). Alle anderen Routen prüfen noch niemanden.

| Route | Zweck |
| --- | --- |
| `GET /auth/login` | Weiterleitung zu Google |
| `GET /auth/callback` | Rückkehr von Google, Session als Cookie, Profil speichern |
| `GET /auth/me` | angemeldeter Nutzer (`name`, `avatarUrl`) oder `null` |
| `POST /auth/logout` | abmelden |
| `GET /boards` | meine Boards samt Mitgliedern, nach Erstellung sortiert |
| `POST /boards` | Board anlegen (`id`, `name`), ich werde Mitglied |
| `POST /boards/:id/members` | Mitglied per `email` hinzufügen (`404` unbekannt, `409` schon Mitglied) |
| `PATCH /boards/:id` | Board umbenennen (`name`) |
| `DELETE /boards/:id` | Board samt Objekten löschen |
| `GET /boards/:boardId/objects` | alle Objekte eines Boards |
| `POST /boards/:boardId/objects` | Objekt anlegen |
| `PATCH /boards/:boardId/objects/:id` | Objekt ändern |
| `DELETE /boards/:boardId/objects/:id` | Objekt löschen |
