# 🎁 LoofaryBot v2

A modular Discord.js v14 bot plus a full web dashboard (Discord OAuth2 login). It covers:
- **Community:** giveaways and drops, welcome / goodbye messages with a private "New here?" intro, tickets, polls, reminders, reaction roles and Lofi radio.
- **Economy and games:** leveling with role rewards, XP gambling, a daily XP pot, an idle game, an XP shop, booster perks, chat XP drops, daily streaks, and a counting game with secret XP goals.
- **Content:** birthdays, a starboard, a forum-based guide library with a visual editor and admin approvals, apply-for-a-role applications, and pet / gun / fish upgrade calculators.
- **Safety:** auto-mod, link safety, an anti-raid honeypot, cases with escalation, lockdowns, media-only channels and full server logs.
- **Admin tools:** server-stat channels, a Discohook-style embed builder, Bot Chat and backups.

Built for 24/7 free hosting on Render, kept alive with UptimeRobot, and backed by a free MongoDB Atlas cluster so nothing is lost on redeploy. Every feature works from slash commands **and** the dashboard.

---

## 1. Project Layout

```
LoofaryBot/
├── index.js                     # Entry point — connects DB, logs in bot, starts web server
├── src/
│   ├── config.js                # Loads & validates all environment variables
│   ├── bot/
│   │   ├── client.js             # Discord.js Client + intents
│   │   ├── commandReference.js   # every command, for /loof help, the dashboard Commands page and the home page
│   │   ├── commands/             # one file per slash command: alerts, automod, autorole, avatar, birthday,
│   │   │                         #   calculate, cases, counting, daily, gamble, greetings (/welcome, /goodbye),
│   │   │                         #   guide, honeypot, idle, levels, lockdown, logs, loof, mediaonly, modActions
│   │   │                         #   (/warn /timeout /kick /ban …), music, perks, poll, pot, purge, reactionrole,
│   │   │                         #   remind, serverinfo, serverstats, shop, starboard, ticket, unlockdown,
│   │   │                         #   userinfo, xpdrop
│   │   ├── events/               # ready, interactionCreate, messageCreate, guildMemberAdd/Remove, …
│   │   ├── cogs/modules/         # core logic, one file per feature: applications, automod, backups,
│   │   │                         #   birthdays, boosterPerks, calculator, chatDrops, counting, daily, gambling,
│   │   │                         #   giveawayForm, giveaways, guideApprovals, guides, help, honeypot, idleGame,
│   │   │                         #   joinTracking, levelColors, leveling, linkSafety, lockdown, logging,
│   │   │                         #   mediaOnly, modCases, music, newMember, polls, reactionRoles, reminders,
│   │   │                         #   serverLogs, serverStats, shop, socialAlerts, starboard, storage,
│   │   │                         #   tickets, welcome, xpPot
│   │   └── utils/                # permissions, durations, autocomplete, error reporting
│   ├── database/
│   │   ├── db.js                 # Mongoose connection
│   │   └── models/               # GuildConfig (most settings), UserLevel, Giveaway, Guide, GuideChange,
│   │                             #   Application, ApplicationForm, CalcProfile, WelcomeConfig, Ticket,
│   │                             #   TicketConfig, ShopItem, ShopOwnership, IdleFactory, XpPot, ModCase,
│   │                             #   LogEntry, AuditEntry, ConfigBackup, Poll, Reminder, …
│   └── web/
│       ├── server.js              # Express app, sessions, route mounting, /health
│       ├── routes/                # auth (OAuth2), dashboard, api, manage, embedBuilder, guides,
│       │                          #   applications, botChat
│       ├── views/                 # EJS templates (home, server picker, dashboard + tab partials,
│       │                          #   guides, applications, embed builder, bot chat)
│       └── static/                # CSS + browser JS (dashboard, embed builder, visual editor,
│                                  #   @/#/: autofill, JSON helpers)
├── docs/                          # ready-to-import data (guides-import.json, new-member-message.json)
└── test/                          # one test file per feature (npm test)
```

## 2. Environment Variables

Copy `.env.example` to `.env` for local dev, or set these in Render's dashboard.
**`TOKEN` and `CLIENT_ID` are unchanged from the original bot** — no need to regenerate them.

| Variable | Required | Notes |
| :--- | :--- | :--- |
| `TOKEN` | ✅ | Discord bot token (unchanged) |
| `CLIENT_ID` | ✅ | Discord application ID (unchanged) |
| `MONGODB_URI` | ✅ | MongoDB Atlas connection string — see §3 |
| `CLIENT_SECRET` | for dashboard login | Discord application client secret |
| `REDIRECT_URI` | for dashboard login | e.g. `https://your-app.onrender.com/auth/discord/callback` |
| `SESSION_SECRET` | for dashboard login | Any long random string |
| `TWITCH_CLIENT_ID` | no | Optional — switches Twitch alerts to the official API (free app at dev.twitch.tv/console/apps) |
| `TWITCH_CLIENT_SECRET` | no | Same app as above |
| `ERROR_ALERT_CHANNEL_ID` | no | A channel (in any server the bot is in) that gets every error with details |
| `PORT` | no | Render sets this automatically |

Without `CLIENT_SECRET`/`REDIRECT_URI`/`SESSION_SECRET`, the bot and giveaways/honeypot/leveling
all still work fine — only the OAuth2 web login is disabled until you add them.

## 3. Free Database Setup (MongoDB Atlas)

MongoDB Atlas's free "M0" shared cluster **does not get shut down for inactivity** — it's the
right choice here for a durable, never-expiring free tier (unlike some serverless free tiers
that pause after inactivity).

1. Go to https://www.mongodb.com/cloud/atlas/register and create a free account.
2. Create a new **free M0 cluster** (any region close to your Render region).
3. **Database Access** → add a database user with a username/password.
4. **Network Access** → add IP `0.0.0.0/0` (allow from anywhere) since Render's IPs aren't static.
5. **Database** → **Connect** → **Drivers** → copy the connection string, which looks like:
   ```
   mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```
6. Add a database name to the path (e.g. `.../loofarybot?retryWrites=...`) and paste the
   whole string as `MONGODB_URI`.

No manual schema setup needed — Mongoose creates collections automatically on first write.

## 4. Discord Application Setup

1. In the [Discord Developer Portal](https://discord.com/developers/applications), open your
   existing LoofaryBot application.
2. **Bot** tab → enable **Message Content Intent** and **Server Members Intent** (both are
   required: message content for the honeypot/leveling message listener, members for
   kick/ban/role actions and join/leave logs).
   The bot needs **Manage Roles** for reaction roles, level rewards and `/lockdown`,
   **Timeout Members** for `/timeout` and auto-mod, **Manage Nicknames** for the XP shop's
   nickname tags, and **View Audit Log** so logs can say who made a change. The invite link on
   the home page asks for all of them. The other gateway intents the bot uses (reactions, bans,
   invites, emoji) don't need switching on.
3. **OAuth2** tab → copy the **Client Secret** into `CLIENT_SECRET`.
4. **OAuth2 → Redirects** → add `https://your-app.onrender.com/auth/discord/callback` (and a
   `http://localhost:3000/auth/discord/callback` entry too if testing locally), matching
   whatever you set as `REDIRECT_URI`.

## 5. Deploying to Render

1. Push this repo to GitHub.
2. Render → New → Web Service → connect the repo.
3. Build command: `npm install`. Start command: `npm start`.
4. Add all the environment variables from §2 in Render's **Environment** tab.
5. Once deployed, point **UptimeRobot** (or any pinger) at `https://your-app.onrender.com/health`
   on a 5-minute interval to keep the free instance awake.

## 6. Features

| Area | Features |
| --- | --- |
| 🎁 Giveaways | Timed giveaways & first-to-click drops, entry requirements, bonus entries, reroll |
| 📈 Leveling & XP | Chat XP, role rewards, name-color roles, multipliers, rank cards, `/daily` streaks, chat XP drops, booster perks |
| 🎰 XP games | Gambling (coinflip, dice, limbo, blackjack, mines, high-low), Daily XP Pot, 🫧 Bubble Factory idle game |
| 🛍️ XP Shop | Auto-react, boosts, extra gambles, nickname tag/change, custom badges, roles, collectibles |
| ✨ Engagement | Birthdays, counting (full maths, grief protection, **secret XP goals**), starboard |
| 🧮 Calculator | `/calculate` pets / guns / fish upgrade costs — every number configurable per server |
| 📖 Guides | Forum guide library, visual editor, index post, multi-message guides, guide links, admin approvals |
| ❓ FAQ | A question → answer list rendered into an embed; anyone posts it with `/faq`, editors manage it with a click-to-edit visual editor or `/faqedit` |
| 🗂️ Applications | Apply-for-a-role forms with requirements and a review channel |
| 👋 Welcome | Welcome / goodbye messages, **"New here?" private intro button** |
| 🎫 Tickets | Panel button, private channels, claim, transcripts, DM on close |
| 🛡️ Safety | Auto-mod, link safety, honeypot, cases + escalation, lockdown, purge, media-only, server logs |
| 💬 Community | Polls, reminders, reaction roles, Lofi radio, creator (Twitch / YouTube) alerts, server-stat channels |
| 🏆 Cat Gunner | Auto-built English / Korean / Japanese channels with live, paginated PlayFab leaderboards (Raid / Monster Hunt / Boss / Main Stage) that refresh every 2h — bot owner only |
| 🖥️ Dashboard | Every setting + Embed Builder, Bot Chat, backups, change history, moderator access |

### Giveaways (`/loof ...`)
Same subcommands as before (`start`, `create`, `end`, `reroll`, `delete`, `list`, `edit`, `ping`,
`help`) — now persisted in MongoDB instead of a local JSON file, and automatically rescheduled
on every restart/redeploy so no giveaway is ever lost or silently skipped.
`/loof help` is an interactive menu anyone can use: an overview of every category, a dropdown to
browse each category's commands (with 🔒 permission tags), and a link to the web dashboard.

### Honeypot (`/honeypot ...` or the web dashboard)
- `setup` a trap channel — posts a live counter embed there.
- `action` sets the punishment: kick, soft ban (ban+unban to purge messages), or permanent ban.
- Any message posted in the trap channel is deleted and the author is instantly punished;
  the counter embed updates in place.
- Caught members get a **DM first** explaining what happened, the likely cause (a compromised
  account, a self-bot, or a mistake), their punishment, and how to secure their account.
  Turn it off with `/honeypot dm enabled:false` or on the dashboard. `/honeypot toggle` pauses the trap.
- `embed` opens an editor to disguise the trap message (title, text, color, footer, image,
  and whether the kick/ban counters show). Also editable with a live preview on the dashboard.

### Leveling (`/levels ...` or the web dashboard)
- XP is awarded per message (15–25 XP, 60s cooldown — tune in `src/config.js`).
- `/levels rank`, `/levels leaderboard` for users. When a member leaves the server their XP/level,
  shop items, Bubble Factory, gamble stats and birthday are deleted, so they drop off the leaderboards
  (moderation history is kept). The leaderboard also tidies up anyone who left before this on view.
- `/levels setrole <level> <role>` (Admin) to configure automatic role rewards.
- `/levels toggle` (Admin) to turn XP gain on/off.
- `/levels announcechannel [channel]` (Admin) to send level-up messages to a specific channel;
  run it with no channel to go back to posting in the same channel the member was chatting in.
  Also configurable on the dashboard's Leveling tab.
- `/levels multiplier add|remove|list` (Admin) — XP multipliers per channel or role. A message
  earns base XP × the channel's multiplier × the member's best role multiplier
  (e.g. `0` in a bot-spam channel, `2` for Server Boosters).
- `/levels givexp`, `/levels takexp`, `/levels resetxp` (Admin) — manual adjustments. Giving XP
  grants any role rewards crossed; taking XP lowers the level but keeps earned roles.
- **Level name colors** (`/levels colorroles …` or the dashboard's Leveling → Level colors tab, off
  by default): every N levels (default 5, up to level 100) members get a cosmetic, permission-less
  `Level N` role in its own color, created the first time anyone reaches that tier. Members hold
  only their highest tier's color, so their name color changes as they level (and moves back down
  if they lose levels). Placement is configurable: just above @everyone, as high as the bot can
  place it (so it overrides other colored roles), or above a chosen role. Any tier can use one of
  your own roles instead, and auto roles can be recolored. **Sync** gives every member the right
  color from their current level; **Delete auto roles** removes the bot-created ones.
- `/levels card` — members customize their rank card (accent color, background image, tagline).
  `/levels cardaccess boosters_only:true` makes it a booster perk.

### Daily XP Pot (`/pot …` or dashboard **Gambling → 💰 Daily XP Pot**, off until set up)
- **Filling:** every XP lost in `/gamble` goes into today's pot (100% by default, adjustable). It
  keeps collecting right up to the draw, including during the countdown. Wins and free plays add
  nothing.
- **Countdown:** 10 minutes before the draw (default **00:00 UTC**, the end of the day), the pot is
  posted in your channel with an optional ping. The embed explains how it works and shows:
  - the pot
  - a live countdown
  - how many members are entered so far
  - the **top 3 pot contributors** (the day's biggest losers)

  It refreshes every 30 seconds.
- **Who's entered:** everyone who chatted in the last hour, with no button to press. By default
  that's 3+ messages in the last 60 minutes, and messages must be at least 20 seconds apart, so
  spamming doesn't help. Bots never count. After a restart it falls back to members who earned
  chat XP in that hour.
- **The draw, with tiered prizes:** winners are picked at random from the active members, and the
  first one picked gets the biggest prize. 1st place gets up to the **top prize** (default 500 XP),
  and every place after gets at most 70% of the place above, from what's left. There are at most
  **5 winners** (configurable, up to 25), never more than the people entered, and no prize under
  10 XP. A night never pays out more than about 1,400 XP with the defaults. Examples:
  - 300 XP pot → 🥇 300.
  - 800 XP pot, 3 entered → 🥇 500 · 🥈 300.
  - 2,000 XP pot (full), 5+ entered → 🥇 500 · 🥈 350 · 🥉 245 · 171 · 119, and 307 of the 615 left
    carries over.
- **Balanced against leveling:** with default leveling, chat pays about 20 XP a minute at most, and
  level 10 takes 3,162 XP in total (level 20: 8,944). So the 500 XP top prize is about 25 minutes of
  non-stop chatting — a nice boost, not a free level. Only **25%** of each gambling loss goes into
  the pot (the rest is gone), so the pot fills slowly. The dashboard's pot card shows these numbers
  for your server's own leveling settings.

  The post turns into the result listing every winner and prize, and a winner message pings them.
- **Pot cap:** the pot holds at most **2,000 XP** (configurable). The moment it's full, it's
  posted and drawn after the usual countdown, whatever the time of day. Losses after that go into
  the next pot; once that one is full too, extra losses are simply gone. Pots never snowball into
  next week.
- **Rollovers:** only **50%** (configurable) of what's left after a draw, or of a pot nobody was
  active for, carries over to the next pot. The rest is gone. A pot under the minimum (default
  100 XP) rolls over quietly without being posted, so quiet days stay quiet. A draw missed by 12+
  hours (bot offline) rolls over the same way.
- **Upgrading:** servers that were still on the old defaults (100% share, 3,000 top prize,
  10 winners, 10,000 cap) are moved to the new ones automatically, and a pot already bigger than the
  new cap is trimmed to it. Values you set yourself are kept.
- **Who's entered:** `/pot entrants` shows everyone entered right now (with their message count), who's
  almost in, and whether *you* are in. `/pot entrants last:true` shows who was entered in the last
  draw. The dashboard's pot card has the same "Entered right now" list, and each of the Recent pots
  can be expanded to see who was entered.
- **Commands:** `/pot view`, `/pot history` and `/pot entrants` for everyone. For staff:
  - `/pot setup` (channel, draw hour, countdown, messages needed, minimum pot, share, top prize,
    winners, pot cap, rollover, ping)
  - `/pot look` (title, text with `{pot}` `{draw}` `{min}` `{window}`, color, images, footer,
    winner message with `{winners}` `{winner}` `{count}` `{pot}` `{prize}` `{rollover}`)
  - `/pot draw` (post now and draw after the countdown, handy for testing)
  - `/pot preview`, `/pot toggle`
- The dashboard has the same settings, a live embed preview, a prize-ladder calculator (type a pot
  size to see the split), the current pot and recent winners.

### Bubble Factory (`/idle`, dashboard **Leveling → 🫧 Bubble Factory**, off until turned on)
A relaxed idle game with **no gambling** — a nicer fit for members who don't like the gambling side,
and it stays separate (you can toggle gambling off and leave this on, or run both).
- **Opt-in:** a factory does nothing until the member **starts** it (`/idle start`, or the ▶️ Start
  button on `/idle play`). They can **pause** any time with `/idle stop` (banked bubbles are kept;
  production just stops until they start again).
- Each running factory makes **🫧 Bubbles** over time, even while the member's away, up to an **offline
  cap** (8h by default; the 🛁 Bigger Tub upgrade extends it). Bubbles wait as "to collect" until the
  member presses **Collect** — only then do they land in the bank to spend. (Opening or refreshing
  the factory just shows what's waiting; it doesn't auto-collect.)
- **"Tub is full" alerts:** when a member's offline storage fills up, the bot **DMs them once** to come
  collect before production is wasted (falls back to a configurable channel if their DMs are closed).
  Admins can toggle this and set the fallback channel on the dashboard.
- **Upgrades** cost Bubbles and raise your rate — 🧽 Scrubber, 🧴 Fancy Soap, 🚿 Jet Nozzles,
  🛁 Bigger Tub, ✨ Extra Shine. Costs grow geometrically, so there's always a next goal, and the
  whole upgrade loop uses Bubbles — never XP — so it can't inflate levels.
- **Cash out** Bubbles into real **XP** at a set rate (10 🫧 = 1 XP by default), **capped per day**
  (300 XP/day by default). The daily cap is what keeps levels sane — even a maxed factory just hits
  the cap faster. Set the cap to `0` to make it bubbles-only (no XP at all).
- `/idle play` opens your factory — a clean embed with a **ready-to-collect** progress bar, your
  bank, production (with your prestige **×multiplier**), storage, cash-out, a **✨ Prestige** panel and
  a **rebirth-progress** bar, a "next upgrade" nudge, and buttons for
  **Collect / Upgrades / Cash out → XP / Refresh / Pause** plus **✨ Rebirth** and **🌟 Prestige perks**.
  `/idle stats [player]` is a detailed read-out of any factory (bank, pending, lifetime, production,
  storage, prestige, perks, upgrades, daily streak). `/idle top` is the factory leaderboard —
  **paginated** with ◀️ ▶️ buttons and flippable between **🫧 Lifetime**, **✨ Rebirths** and
  **🔥 Streaks** boards; `/idle help` is a step-by-step guide. Collecting plays a filling-bubble animation.
- **🎁 Daily streak bonus:** `/idle daily` (or the **🎁 Daily** button) once a day grants a reward worth
  a few hours of your current production, **+% for each day of your streak** (capped). Miss a day and the
  streak resets. Fully configurable (size, streak %, max streak) — or turn it off.
- **💎 Golden Bubble:** every **Collect** has a configurable chance to strike a Golden Bubble worth a big
  multiple of the haul (the 🍀 **Lucky Charm** prestige perk raises the odds). Turn it off or retune the
  chance/payout any time.
- **✨ Rebirth (prestige) — fully optional:** when enabled, once your **lifetime 🫧** passes the threshold
  you can **Rebirth** — reset your bank and upgrades for a **permanent +% production** boost and **⭐
  Prestige Stars**. Each rebirth needs more lifetime than the last (so it stays balanced), and your
  lifetime, stars and perks are always kept. Spend Stars in **🌟 Prestige perks** — all permanent and
  stacking through every rebirth: **🌟 Golden Touch** (+8% production), **🪺 Nest Egg** (start each
  rebirth with bubbles), **🛢️ Deep Reserves** (+offline storage), **💧 Overflow Valve** (+your daily XP
  cap) and **🍀 Lucky Charm** (+Golden Bubble chance). A server can run the factory with rebirth **off**
  entirely (`/idle admin rebirth enabled:false` or the dashboard).
- `/idle start` / `/idle stop` start and pause your own factory. **Staff commands**
  (`/idle admin …`, needs Manage Server): `toggle` turns the game on/off server-wide,
  `give @user <amount>` rewards bubbles, `take @user <amount>` removes them, `reset @user` wipes a
  factory, `upgrade` / `upgrades_reset` tune the upgrade tree, `rebirth` configures the prestige loop
  (base cost, growth, bonus %, star rarity, **on/off**), `daily` configures the 🎁 bonus (on/off, hours,
  streak %, max streak), `golden` configures the 💎 Golden Bubble (on/off, chance, multiplier),
  `stars @user <amount>` grants/removes ⭐ Stars, and `setrebirth @user <count>` sets a rebirth level.
  **Everything here is also on the dashboard** (Leveling → Bubble Factory).
- **Configurable upgrades:** each upgrade's **base cost**, **effect per level**, **max level** and
  whether it's **available** can be tuned per server — with `/idle admin upgrade` or the dashboard's
  **🏭 Upgrades** editor (Save / Reset to defaults). Disabled upgrades vanish from the shop.
- The dashboard (Leveling tab) configures **everything** the slash commands do — grouped into **Core**,
  **Cash-out**, **"Tub is full" alerts**, **✨ Rebirth**, **🎁 Daily streak bonus** and **💎 Golden
  Bubble** sections — with a live **"At these settings"** preview, the editable **🏭 Upgrades** table,
  and the **biggest factories** leaderboard, all under an animated bubble header.

### XP Gambling (`/gamble ...` or the dashboard's Gambling tab)
- Every finished game shows the player's updated XP balance and level, win or lose.
- `coinflip` — 50/50, pays `2 × (1 − edge)`.
- `dice` — rolls 0.00–99.99. Bet **under** or **over** a target you pick (1–95% chance); pays
  `(1 − edge) × 100 ÷ chance`, e.g. 50% → 1.92x, 10% → 9.60x. The `target` option previews the odds
  and payout as you type.
- `limbo` — pick a target multiplier from 1.01x to 1,000x. The result multiplier reaches your target
  with a `(1 − edge) ÷ target` chance (2x ≈ 48%, 100x ≈ 0.96%); if it does, you win `target × bet`.
- `blackjack` — 6-deck shoe, dealer stands on 17, blackjack pays 3:2, double down on the first
  two cards (no splits). The house edge is taken from winnings.
- `mines` — a 5×5 board with 1–24 mines. **More mines pay more:** every gem multiplies your
  winnings by `tiles left ÷ safe tiles left`. With the default edge, 3 gems pay ×1.09 with 1 mine,
  ×1.43 with 3 mines and ×4.85 with 10 mines. Hit a mine and the bet is lost; cash out any time. The board shows the
  payout ladder for the next few gems, and the `mines` option previews it as you type.
- `highlow` — call whether the next card (A–K) is higher-or-same or lower-or-same. Each correct
  call multiplies winnings by `1 ÷ chance`. You can skip a card, and cash out any time.
- **Free play:** if a loss leaves a player below the minimum bet, they get one free **300 XP** bet
  (their next `/gamble` uses it automatically; they keep any winnings). At most once per 24 hours
  per member so it can't be farmed — amount, cooldown and on/off are on the Gambling page or
  `/gamble config`. A free play interrupted by a restart gives the free play back, not XP.
- The **house edge** (default 4%) is taken once from every payout, so every bet returns 96% on
  average whatever strategy is used. Admins set the edge, min/max bet, and an optional
  gambling-only channel with `/gamble config`. Bets are taken atomically up front, so the same
  XP can't be spent twice.
- **Daily limit:** members can play **10 games a day** by default (resets at midnight UTC). Every
  result shows how many plays are left. Change it (0 = unlimited) with `/gamble config
  daily_limit:` or the dashboard. A game that fails to start doesn't use a play.
- **`/gamble stats`** shows games played, W/L, win rate, XP wagered, net XP, biggest single win
  (game and multiplier), current, best and worst streaks, and a per-game breakdown — for you or any
  member. `/gamble stats server:true` shows server totals and the top players. The dashboard's
  Gambling page has a Top gamblers table. Refunded games aren't counted.
- **Daily win limit** (default **+1,000 XP** a day, `/gamble config daily_win_cap:` or the dashboard;
  0 = off): the most XP a member can come out ahead from gambling each day, counting wins minus
  losses. A game never pays past what's left of it; mines and high-low cash out automatically when
  they reach it. Once a member hits it, more bets wait until midnight UTC. Without it, a few lucky
  all-in bets could turn 500 XP into level 13 in minutes. `/gamble info` shows each member's plays
  and winnings left today.
- **Max win per game** (optional, `/gamble config max_win:` or the dashboard): caps what one game
  can pay. Mines and high-low cash out automatically when the cap is reached.
- **Dismissed the private controls?** The game keeps going. `/gamble resume` (or the **Show my
  controls** button on the "finish your game" message) brings them back. Left alone, the game ends
  after 3 minutes as below, so nothing is lost.
- An idle game ends after 3 minutes: winnings are cashed out, blackjack auto-stands, and a game
  with nothing won yet is refunded. Restarts settle or refund open games too.
- Others can watch a game live on its public board, but only the player gets working buttons, in a
  private copy of the board.
- Stuck games can't lock anyone out or keep their XP:
  - Game commands answer Discord instantly, so the 3-second reply window can't be missed.
  - If the board still can't be posted, the bet is refunded on the spot.
  - A minute-by-minute sweep ends games whose timer was lost and refunds bets from games that
    vanished, with a notice in the channel.
  - Settling a game "claims" its stored bet, so a stake is never refunded twice, even while the old
    and new copies of the bot overlap during a redeploy.
- **`/gamble sync`** fixes a stuck player on demand: it ends your game now and returns XP from any
  game that didn't finish. Admins with Manage Server can run `/gamble sync everyone:true` for the
  whole server.

### Giveaways: requirements & drops
- Every way of starting one offers the same options: **type** (timed giveaway or first-to-click
  drop), channel, duration, winners, ping (@everyone, @here and/or a role), color, button emoji,
  description, and entry requirements (roles, days in the server, XP level).
- **Role requirements** come in three flavours that can be combined:
  - **Any of** — members need at least one of the listed roles (e.g. a USA **or** Russia giveaway).
  - **All of** — members need every listed role (e.g. must be **USA and Android**).
  - **Blocked** — members with any listed role are kept out (e.g. a USD-Amazon giveaway that
    excludes the Russia role).
  `/loof start`/`requirements` take `role` (any-of), `must_have_role` (all-of) and `blocked_role`;
  the `/loof create` form and the dashboard let you pick several roles for each list at once.
  - `/loof start` takes them all inline (`type:` picks timed or drop).
  - `/loof create` opens a form (type, channel, prize, duration, winners), then a private setup
    panel with a live preview and buttons for **Description & look**, **Requirements** and **Ping**.
    **Start** stays disabled until everything is valid.
  - The dashboard's **Giveaways** page has the same form, plus **Duplicate** to reuse a past one.
- `/loof edit` changes the prize, winners, end time (`ends_in`), description, color or emoji.
  `/loof requirements` adds, changes or clears requirements. Entrants who no longer qualify are
  skipped at the draw.
- Members who don't meet the requirements can't enter. Clicking **Enter** (or **Claim!**) shows them a
  private ✅/❌ checklist of every requirement, e.g. "❌ Be **Level 5+** (you're Level 3)".
- Discord-managed roles such as **Server Booster** can be picked as a required role, a bonus-entry
  role, an XP-multiplier role or a ping. They're left out of role pickers where the bot would have
  to hand the role out (level rewards, auto-role, reaction roles, birthday role), because Discord
  doesn't allow that.
- Every `message_id` option autocompletes — start typing the prize. Duration options suggest
  common values and show what you typed (e.g. `90m (1h 30m)`).
- `/loof drop` posts a **Claim!** button; the first N members to click win instantly.
- **Bonus entries:** give members with certain roles extra tickets (e.g. Boosters +2 = 3 tickets).
  Their best bonus counts. Set it with `bonus_role`/`bonus_entries` on `/loof start` and
  `/loof edit`, in the `/loof create` Requirements form, or on the dashboard. Draws are weighted
  and fair (cryptographic randomness), and rerolls prefer people who haven't won yet.
- **Numbered winners:** with 2+ winners, the end message and the result embed number them
  (**Winner 1:** @a, **Winner 2:** @b, …) so you can hand out a different prize per place
  ("Winner 1 gets X, Winner 2 gets Y"). A single winner is announced plainly.
- **Entrants:** `/loof entries` or the dashboard's **👥 Entrants** button lists who entered and
  their ticket counts. The dashboard can also remove an entrant.
- Older giveaways created before the type/requirements options existed now open correctly in the
  dashboard's **Edit** and **Duplicate**.

### Moderation & Security
- **Cases:** `/warn`, `/timeout`, `/untimeout`, `/kick`, `/ban` (optionally temporary, by user ID,
  with message deletion) and `/unban` each create a numbered case. The member is DM'd the reason
  (turn off with `/cases dm`), and the action is logged under the new *Moderation actions* log
  event. The bot refuses actions on the owner, admins (timeouts), yourself, or anyone at or above
  your top role. Temporary bans are lifted automatically.
- `/cases user|recent|view|reason|revoke|delete` browses and edits the history. Revoked warnings
  stay on record but stop counting.
- **Warning escalation:** `/cases escalation add warnings:3 action:kick` (or timeout/ban with a
  duration). At that many active warnings the action happens automatically.
- `/slowmode interval:30s` (or `off`) for a channel.
- Dashboard **Moderation** page: a *Cases* tab to take action and search, revoke, edit or delete
  cases; plus *Lockdown & purge*, *Media-only* and *Escalation & DMs* tabs.
- **Auto-mod** (`/automod` or dashboard **Moderation → Auto-mod**, off until you turn it on). It
  catches spam without punishing fast typers:
  - 🌊 **Message spam:** 7+ messages in 5 seconds.
  - 🔁 **Repeated messages:** the same text 4 times in 30 seconds, ignoring case and spaces.
  - 🧱 **Text walls:** the same line or word over and over, "aaaaaa…", or 30+ lines. Code blocks are fine.
  - 📣 **Mention spam:** 5+ people or roles in one message, or trying @everyone/@here without
    permission.
  - 🔗 **Invites to other servers.** Invites to your own server are fine.
  - 🛡️ **Unsafe links** (on by default once auto-mod is on). Works offline, with no paid service.
    Well-known sites (YouTube, Twitch, GitHub, Tenor, Reddit, Spotify, Steam, Wikipedia…) are always
    fine. These are removed:
    - sites pretending to be Discord, Steam, Roblox, PayPal or Epic ("discord-nitro.gift",
      "steamcommunlty.com", "dlscord.com") and lookalike letters (punycode)
    - disguised links: `[discord.com/gift](https://scam.site)`, or `https://discord.com@scam.site`
    - "free Nitro / Steam gift" messages with an unknown link
    - link shorteners (bit.ly, tinyurl, grabify…), raw IP addresses, and direct downloads of
      programs (.exe, .apk, .msi, .scr…), each of which can be allowed
    - 🔞 **adult / NSFW sites** (on by default): a built-in list of 450+ porn, cam, hentai, fan-site
      and hookup domains (`src/bot/cogs/modules/data/nsfwDomains.js`), the adult-only TLDs
      (.xxx, .porn, .sex, .adult), addresses built from obvious words ("porn", "hentai", "nsfw",
      "xxx", "milf"…), and NSFW subreddits in reddit links. Normal addresses that just contain those
      letters (essex.ac.uk, unisex shops) are fine. **Channels marked NSFW in Discord skip this
      check**, and a site on the approved list is always allowed. These get a normal strike with a
      🔞 "adult links aren't allowed here" note.
    - anything on the server's **block list**

    Scam links (fake brands, disguised links) **mute straight away** by default, because they
    usually come from hacked accounts. Other unsafe links get a normal strike. With **Only approved
    sites** mode, every other link is removed too, with a short note and no strike. Sites on the
    **approved list** (and their subdomains) are always allowed. Edited messages are checked too.
    `/automod links` changes it, and `/automod checklink` (or **Test a link** on the dashboard)
    shows what would happen to a link.
  - 🌐 **Link spam** and 🔠 **caps spam:** optional, off by default.

  Offending messages are deleted and the member gets a strike. By default that's **2 warnings,
  then a 1 hour timeout**, and a short notice ("Warning 1/2") deletes itself after 8 seconds.
  - One burst of spam counts as one strike.
  - Strikes are forgotten after 24 hours, and a mute starts the count over.
  - Staff (Manage Messages) and exempt roles or channels are never checked.
  - Every catch is a numbered case and is logged.

  All thresholds, the number of warnings and the mute length can be changed.
- **Logs cover everything** (each type can be switched off):
  - message edits, deletes and purges (with a transcript)
  - joins and leaves
  - voice activity
  - role changes
  - nicknames, timeouts, boosts and server avatars
  - bans and unbans made anywhere
  - channels, server roles (with permission changes) and threads
  - invites, and emoji and stickers
  - server settings
  - slash commands used
  - moderator actions, auto-mod catches and shop purchases

  When the bot has View Audit Log, entries say who made the change.
- **Storage:** the dashboard's **Log viewer** keeps history for 30 days by default (7, 14, 30, 60 or
  90 under **Logs → Settings → Storage**). A server also keeps at most **20,000 entries**, the newest,
  so a busy day can't flood the database. Older entries are deleted every hour, or right away with
  **Clean up now**. Also cleaned automatically:
  - finished chat drops after 30 days
  - ended polls after 90 days
  - ended giveaways after 180 days
  - ticket transcripts 180 days after the ticket closes (the ticket stays in History)

  Posting logs to a Discord channel is optional.
- Message edit/delete logs include a **Jump to message** button, and edits highlight exactly what
  changed (~~removed~~ words struck through, added words in bold).
- `/logs set #channel` — logs message edits/deletes, member joins/leaves, voice joins/leaves/moves,
  and role changes. `/logs toggle` switches individual event types; also on the dashboard's Logs tab.
- `/lockdown scope:channel|server` — denies Send Messages (and thread creation/posting) for
  @everyone and any non-staff role that explicitly allowed it. Roles with Administrator or
  Manage Messages keep talking. `/unlockdown` restores every permission exactly as it was.
  The honeypot channel is left alone.
- `/mediaonly add #channel` (or dashboard → Moderation → Media-only channels) — posts without an
  attachment are removed with a short notice that deletes itself (one per member every 20
  seconds). Options: links count as media (default on), a comment thread on every post, and
  whether staff (Manage Messages) can post anything. Chat inside threads is always allowed.
  `/mediaonly remove` and `/mediaonly list` manage them. Removed posts don't earn XP.

### Tickets (`/ticket …` or the dashboard's **Tickets** page)
- `/ticket setup channel:#support` posts a panel with an **Open a ticket** button. Options (all also on
  the dashboard, with a live preview): the category tickets are created in, up to 3 support roles (10
  on the dashboard), channel names (`ticket-0001`, `ticket-username`, `username-0001` or your own with
  `{number}`/`{username}`), open tickets per member (default 1), asking members what they need first,
  the welcome message inside tickets, and the panel's title, text, color, thumbnail, banner, footer and
  button label / color / emoji. Saving again updates the panel in place.
- **Locked down by default:**
  - The panel channel is **button-only**: members can see the panel and click the button, but can't
    send messages, react or start threads there.
  - The ticket category is **hidden** from everyone except support roles and admins.
  - Each ticket can only be seen and talked in by the member who opened it, the support roles and
    administrators (plus LoofaryBot); nobody can start threads inside it.
  - These permissions are re-applied whenever ticket settings are saved or the panel is posted, which
    also repairs tickets whose permissions were loosened by hand or whose support roles changed.
  - Both locks can be turned off (`/ticket setup lock_panel_channel:false hide_category:false` or the
    dashboard). Only administrators and the support roles count as support. It starts with a welcome message and **🔒 Close · 📌 Claim · 🔔 Ping user**
  buttons. Claiming shows who's handling it; `/ticket add · remove · rename` manage it.
- **Closing** (button, `/ticket close`, or the dashboard) asks for an optional reason, then: DMs the
  member *"Your ticket #12 in Server has been closed by Staff. Reason: …"*, saves a transcript, posts
  a summary + `.txt` transcript to an optional log channel, and deletes the channel after a countdown
  (5 seconds by default). Only the member who opened it or support can close a ticket.
- The dashboard page has **Open tickets** (claimed by, jump to channel, close), **Setup & panel**
  and a searchable **History** of closed tickets with their transcripts (view or download).
- Turn the whole system on/off with its sidebar switch or `/ticket toggle`. Ticket channels deleted
  by hand are marked closed automatically.

### Community Tools
- `/reactionrole create` posts a role panel (buttons, multi-pick dropdown, or pick-one dropdown);
  `add`/`remove` roles by the panel's message ID (up to 25 roles).
- `/poll create question:"…" options:"A | B | C"` with optional `duration`, `anonymous`, and
  `multiple`. Public polls list who voted; anonymous ones show counts only. `/poll end` closes early.
- `/remind me in:2h message:…` (DM, falling back to the channel if DMs are closed),
  `/remind channel …`, `/remind list`, `/remind cancel`. Reminders and timed polls are stored in
  MongoDB and survive restarts.

### Welcome & Goodbye Messages (dashboard **Welcome** tab, `/welcome`, `/goodbye`)
- `/welcome set|toggle|test|show` and `/goodbye …` manage the channel, text and on/off from Discord.
  The dashboard's **🚪 Goodbye** tab posts a message when someone leaves (same placeholders,
  optional embed, nobody is pinged).
- Fixed: auto-role no longer switches itself off for servers set up before the on/off option existed.
- Greets every new member in a chosen channel with text, an optional rich embed, or both.
- Placeholders: `{user}` (mention), `{username}`, `{server}`, `{membercount}`; use `{avatar}` as the
  thumbnail URL to show the new member's avatar. Only the new member is ever pinged.
- The tab has a live Discord-style preview and a **Send test** button that posts the current
  form using you as the new member. **Design in Embed Builder** opens the full Embed Builder
  with the welcome message loaded; its **Use as Welcome Message** button saves it back.

#### "New here?" button (dashboard **Welcome → 🧭 New members**, `/welcome newmember`)
- Puts a button (default **👋 New here? Click me**) under the welcome ping. A new member who presses it
  gets your intro as a private **"Only you can see this"** message — commands, channels, how things work.
  (Discord only allows private messages as a reply to a click or command, so it's a button rather than
  something sent on join — and nobody gets an unexpected DM.)
- The message is Discord JSON with **up to 10 embeds** and the welcome placeholders (`{user}`, `{username}`,
  `{server}`, `{membercount}`, `{avatar}` as an image / thumbnail). Design it in the dashboard's JSON box
  (live preview), or in the Embed Builder with **🧭 Use as "New here?" message**. **↺ Starter message**
  loads a ready-made intro; **📨 DM me a test** sends it to you.
- Fully customizable: on/off, whether it sits on the welcome message, button text / emoji / color.
- **Panel:** post the same button in any channel (e.g. #start-here) so anyone can open it again later —
  posting again in the same channel updates it in place (`/welcome newmember_panel`).
- `/welcome newmember_preview` shows the private message as a new member would see it.
- `docs/new-member-message.json` is a ready message for the Loofary server (guide forum, guide index,
  counting, giveaways role, tickets, XP drops) to paste into the JSON box.

### Join Analytics (dashboard **Overview** tab)
- Every join and leave is recorded automatically. The Overview's **Member curve** shows joins,
  leaves and net change per day or week over 7 days to 1 year. Stat cards show week-over-week and
  day-over-day trends, and **Server goals** tracks the next member milestone, how many members
  have earned XP, and progress to the next boost tier.
- Leaves can only be tracked from the moment this feature is deployed (Discord keeps no history).
- **Sync Join Data** backfills history from every current member's join date (members who left
  can't be recovered, and rejoiners only report their latest join). Limited to once per 5 minutes.

### Creator Alerts (`/alerts …` or the dashboard's **Alerts** page)
- Twitch go-live and YouTube upload alerts, each with its own channel, ping role (or @everyone),
  message and embed (placeholders `{name}` `{title}` `{url}` `{game}`), and a pause switch.
- Follow any streamer by pasting their twitch.tv link (or username) — nothing is hard-coded and no
  setup is needed. Twitch is checked every 2 minutes; when a stream ends, its alert is edited to
  "Stream ended · streamed for 2h 5m" without a second ping.
- Without keys the bot uses the public connection twitch.tv's own site uses (unofficial — Twitch
  could change it). Set `TWITCH_CLIENT_ID`/`TWITCH_CLIENT_SECRET` to use the official API instead.
- YouTube uses the channel's public RSS feed every 5 minutes — no API key. Following a channel
  never announces its old videos, and at most 3 new videos are posted per check.
- Alerts in announcement channels are auto-published to followers.

### Chat drops (`/xpdrop …` or dashboard **Leveling → Chat drops**)
- Fully automatic: every 30–90 minutes (random, configurable) LoofaryBot posts **🎁 XP Drop!** with a
  **Claim** button in one of your chosen channels. The first to click wins a random **50–250 XP**
  (configurable, rounded to 5).
- Usually one winner; sometimes 2 (22%) or 3 (8%). Each winner gets the full amount.
- When it's claimed, the drop closes and a one-line congrats is posted in the same channel without
  pinging anyone. Drops nobody claims within the window (default 2 minutes) are deleted quietly.
- Drops only land in channels people are actually chatting in (default: 3+ messages in the last 10
  minutes, bots don't count). Quiet channels wait until someone talks.
- Only one drop is open at a time, claims are atomic (a click race gives exactly the right number of
  winners), and drops survive restarts. Nothing happens while leveling is off.
- `/xpdrop setup` (channels, XP range, timing, activity, claim window) · `now` · `status` · `toggle`.

### XP Shop (`/shop …` or the dashboard's **XP Shop** page)
Members spend XP on fun extras. The shop is open by default and comes with starter items:

| Item | Price | What it does |
| --- | --- | --- |
| ✨ Auto-react | 2,500 XP | LoofaryBot reacts to your messages (at most every 45s) with **your** emoji. Toggle it on/off. |
| ⚡ XP Boost (24h) | 1,500 XP | +50% chat XP for 24 hours. Buying again adds another 24 hours. |
| 🎲 +3 Gambles | 800 XP | Three extra `/gamble` plays today. |
| 🏷️ Nickname tag | 1,200 XP | An emoji of your choice in front of your name. Toggle it off and your old nickname comes back. |
| 📝 Nickname change | 1,000 XP | Set your own server nickname — for members who can't change it themselves (boosters usually can). Buy again any time to change it. |
| 🎖️ Custom badge | 3,000 XP | Fully yours: your **title, emoji and color** on `/levels rank` and the leaderboard. |
| 🏆 Golden Loofa | 10,000 XP | A collectible trophy for your rank card. Only 10 exist. |

- **Using the shop:** `/shop view` shows the shop with a buy menu. `/shop buy`, `/shop inventory`,
  `/shop toggle` and `/shop customize` (emoji, badge title, badge color) cover the rest. For the
  Nickname item, `/shop buy item:Nickname name:YourName` (or a box pops up from the menu).
- **Safe payments:** XP is taken atomically, so a member can't overspend, and limited stock can't
  oversell. If an item can't be delivered (for example a role above the bot), the XP is refunded.
- **Dashboard:** edit, hide, reorder or delete any item, or add your own of any kind. Each item can
  have:
  - a **role** (optionally temporary, e.g. VIP for 24h)
  - collectibles, boosts with any multiplier and length, or extra gambles
  - stock, a limit per member and a minimum level

  Roles with Administrator or Manage Server can't be sold. The **Member items** tab shows what
  someone owns, and lets you **give** items for free or **take one away**. **Recent purchases** and
  totals are shown too, and every purchase is logged.
- Spending XP lowers XP (and possibly level), just like gambling. Role rewards already earned are kept.

### Birthdays (`/birthday …` or dashboard **Engagement → Birthdays**)
- Members save their birthday with `/birthday set` (month and day only, no year).
- Once a day, at the hour you pick (UTC, default 14:00), LoofaryBot posts **one** message wishing
  everyone whose birthday it is. The message is customizable with `{users}`, `{count}` and `{server}`.
- Optional extras: a **birthday role** for the day (taken back after 24 hours) and an **XP gift**.
- Feb 29 birthdays are celebrated on Feb 28 in other years. Members who left and bots are skipped,
  and the post never repeats on the same day, even after a restart.
- `/birthday upcoming` and the dashboard list the next birthdays.

### Counting (`/counting …` or dashboard **Engagement → Counting**)
- Members count up one number at a time in a counting channel. Right numbers get ✅, every 100 gets
  💯, and the number that beats the best run gets 🏆.
- A **wrong number resets** the count to 0 with a short message. If two people send the same right
  number at the same moment, the slower one gets 👀 instead of a reset.
- **Grief protection (on by default):**
  - **Take turns** — counting twice in a row doesn't reset the run; the extra count is just **deleted**
    with a "take turns" nudge, so a griefer can't wipe the count by double-posting.
  - **Numbers only** — normal chat in the channel is deleted so it stays all numbers (staff with
    *Manage Messages* are exempt). Turn it off to let people chat.
  - **Slowmode** — the channel is put in slowmode (default **1200s / 20 min**; set 0 to disable) so
    nobody can spam the channel. Needs *Manage Channels*.
- **Maths** count when **allow sums** is on — not just `3*4`, but full expressions:
  - PEMDAS with `+ - * / % ^` (or `**`) and brackets, superscript powers (`3²`, `2⁻¹`), implicit
    multiplication (`2(3)`, `2π`, `2√9`), `×` `÷` `−` `·`, and `17 mod 5`.
  - Factorials (`5!`), roots (`√144`, `∛27`, `³√27`, `∜16`, `root(27,3)`), functions (`sqrt`, `abs`,
    `floor`, `gcd`, `lcm`, `nCr`/`choose`, `nPr`, `log`, `min`, `max`, …), constants (`pi`/`π`, `e`,
    `tau`, `phi`), and even summations `∑(i,1,5,i)`, products `∏(i,1,5,i)` and integrals `∫(x,0,3,2x)`.
  - Discord formatting (`**5**`, `*5*`, `||5||`, `# 5`), keycap emoji (`5️⃣`, `🔟`), thousands
    separators (`1,000`) and `2e3` are understood. Floating-point near-misses (`0.1+0.2+0.7`, `4.35*100`)
    count as the whole number they are.
  - Chat after the maths is fine (`3*4 nice`, `5 🔥`, `5.`). But if the bot **can't read all of the
    maths** (`2 3`, `5th`, `10%`), or it works out to a fraction / negative (`7/2`, `2-5`), the message
    gets **❓** with a short reason — it **doesn't count and never resets the run**. (It never counts
    just the part it understood.)
  - It's a safe evaluator (no `eval`) with every loop — including factorials and `nCr` — capped so it
    can't be abused.
- If someone deletes or edits the latest count, the bot re-posts an authoritative record and the
  stored number never changes.
- **`67+67` easter egg** (needs sums on): if someone writes `67+67` (= 134) as their count, it still
  counts, but their message is swapped for a bot post that @-mentions them, states the real count, and
  gently roasts the "6-7" meme. 67 is cringe.
- **🎯 Secret goals** (`/counting goals` or dashboard **Engagement → Counting → Secret goals**, off by
  default): every **15** numbers (configurable), **everyone who has counted in the current run** gets XP.
  - The XP climbs per goal within a run: the first pays the **base** (100), each later one the **step**
    more (+50 → 100, 150, 200…), with an optional cap.
  - **Bonus numbers** are goals too and pay the ladder **plus** a bonus — by default every **100 → +250** and
    every **1000 → +2,500** (add, remove or change them).
  - A wrong number resets the run, who's in it, and the ladder. Members aren't told where goals are — it's a
    surprise. The announcement is customizable (`{number}` `{xp}` `{base}` `{bonus}` `{bonusText}` `{people}`
    `{s}` `{goal}` `{mentions}`), optionally pinging the winners. A goal never pays twice.
  - The dashboard shows a preview of what each goal pays; `/counting status` shows staff the next goal.
- Long maths is read in full (up to Discord's 4,000-character limit) — never cut off and counted as a
  partial result. If the same message is delivered twice (e.g. two bot instances overlapping during a
  deploy), it's counted once and never judged wrong.
- `/counting set` (or the dashboard) fixes the count after an unfair reset.
- **`/counting ban user [duration]`** blocks a member from the counting channel — automatically: the bot
  makes a **🔇 Counting Banned** role (once), denies it **Send Messages** in the counting channel, and
  adds it to the member. Leave the duration off for a permanent block, or set one (e.g. `2h`, `7d`) and
  it lifts itself. `/counting unban user` removes it; `/counting status` lists who's blocked. (The bot
  needs **Manage Roles**, and its own role above the ban role.)

### Auto-Replies (`/autoreply …` or dashboard **💬 Auto-Replies**)
Watch **every channel** for keywords and reply automatically — a lightweight "custom commands" / FAQ bot.
- **Triggers:** each has its own **keywords**, a **match mode** (whole word, contains, exact message,
  starts-with, or regex), and a **response** — plain text or a rich embed. Text supports `{user}`,
  `{username}`, `{server}` and `{channel}`.
- **Match ALL keywords** (optional): fire only when *every* keyword is in the message, in any order —
  perfect for question phrasings. e.g. keywords `codes, redeem` catches "what are the codes we can
  redeem?" and "redeem codes?" but not a stray mention of "codes".
- **Options per trigger:** reply to the message (or send a plain message), case-sensitive matching, and
  optionally **delete the message** that triggered it.
- **Exclusions:** each trigger can **ignore specific channels** and **ignore members with chosen roles**.
- **Anti-spam:** a per-channel cooldown (default 3s) stops a reply storm, and only the first matching
  trigger fires per message. Bots never trigger it, and responses never ping `@everyone`/roles.
- **Target newcomers (optional):** set a **max level** so auto-replies only fire for members *under* it
  (e.g. 3 → only levels 0–2) — keeps the FAQ replies aimed at new members, not veterans. 0 = everyone.
- **Set up anywhere:** `/autoreply add keywords:… response:…` (with `match`, `as_reply`,
  `delete_trigger`, `ignore_channel`, `ignore_role`), `/autoreply exclude`, `/autoreply list/toggle/remove`,
  and `/autoreply settings` (master switch + cooldown). The dashboard page adds rich-embed responses and
  multi-channel/role exclusions.

### Starboard (`/starboard …` or dashboard **Engagement → Starboard**)
- Messages with enough ⭐ (default 3, or your own emoji) are reposted in the starboard channel with
  the text, the first image and a jump link.
- The star count on the post keeps updating (🌟 at 10+, 💫 at 25+). If stars drop below the
  threshold the post is removed, and deleting the original removes the copy too.
- Stars from the author (unless allowed) and bots don't count. NSFW channels never feed a non-NSFW
  starboard, and you can ignore channels. Threads follow their parent channel.

### Guides (`/guide …` or the dashboard's **📖 Guides** page)
A server guide library built on a **forum channel**. Each guide is a forum post the **bot owns**, so an
editor can update it later and the live post edits itself in place — no deleting and re-posting.
- **Setup:** `/guide setup forum:#guides editor_role:@Guide Editor` — picks your existing forum, adds an
  editor role, and auto-creates a private **#guide-editors** channel (or point it at an existing one).
  It also creates a pinned **📖 Guides Index** post.
- **Auto-updating index:** the pinned legend lists every guide grouped by tag with jump-links, rebuilt
  automatically whenever a guide is added, edited or removed.
- **Browse (everyone):** `/guide view <name>`, `/guide list [tag]`, `/guide search <text>`.
- **Edit (editors):** the dashboard Guides page has a **visual (what-you-see-is-what-you-get) editor** that
  looks like the Discord post: click any text to edit it, select text and use the toolbar (bold, italic,
  underline, strike, H1–H3 headings, small grey text, bullet / numbered lists, quotes, code, links,
  spoilers, and an emoji picker with the server's emojis). Click-to-toggle **tag chips**,
  per-embed colour / image / thumbnail / fields with add, reorder and remove, and a raw-JSON escape hatch for
  pasting from an AI or Discohook. It's **phone-friendly** (stacked layout, big tap targets, sticky toolbar).
  `/guide create` and `/guide edit` open it on a private link (`?edit=<slug>`); `/guide delete` removes a guide
  and its post. `/guide view` shows an inline preview with an **Open full guide** button.
- **Autofill:** type `:` for the server's emojis, `@` for members and roles, `#` for
  channels — in the guide editor and every dashboard text field. `:name:` shortcodes are turned into the
  server's custom emojis when a guide is saved.
- **Multi-message guides:** a guide can be several messages in one post (**+ Add message**, up to 20) — e.g.
  all the FAQs in one post with one message per section. Each message is edited in place, in order.
- **Guide links:** write `guide:slug` (a guide's post) or `guide:slug#key` (one message in it) as a link and
  it becomes a real Discord jump link when published — links update themselves when guides move.
- **Index post:** the pinned index can be edited like a guide (name, title, colour, intro, footer with
  `{count}`). Guides marked **Include in index** (or tagged "Start Here") are shown at the top of the index
  post instead of getting their own post, so there's one pinned "start here". The post name never changes
  on its own (Discord logs every rename), and **Repost** re-creates it if needed.
- **Approvals:** guide editors' new guides and deletions wait for an admin (edits too, if switched on in
  Settings). Requests post in the editors channel with **Approve / Reject** (with a note) and a preview link,
  admins can decide on the dashboard too, and the editor is DMed the result. Admins never wait.
- **Fast saves:** only what changed is sent to Discord (unchanged messages, tags and titles are skipped), so
  big guides save quickly instead of waiting on Discord's rate limits. The editor reports errors and never
  hangs on "Saving…".
- **Organise:** the page lists guides with a **filter** box and **▲ ▼ reordering** — the order you set is the order the
  pinned index uses.
- **Roles & access:** editors are a role you choose (plus Manage Server). On the dashboard, guide-editor
  roles can open **only** the Guides page — nothing else. Admins additionally get **Settings** and a
  bulk **Import** (paste a JSON array of guides — ideal for porting an existing guide set; each entry
  takes a title, tags, a body, optional extra messages, image URLs and "include in index"). Importing a
  title that already exists updates that guide in place. `docs/guides-import.json` is the full Loofary
  guide set (PureMiracle's guide + FAQs). Guide editors who open the dashboard go **straight to the Guides
  page**.
- `/guide editor_add`/`editor_remove` manage editor roles; `/guide legend` rebuilds the index.

### FAQ (`/faq`, `/faqedit …`, or the dashboard's **❓ FAQ** page)
A server-wide FAQ built from **question → answer entries**. The bot renders them into an embed (each
question is a field, chunked across embeds so a long FAQ still fits Discord's limits). No forum, index,
categories or approvals — just a list you post.
- **Post (anyone):** `/faq` posts the FAQ in the current channel. It's open to everyone, so a helper can pull
  it up for someone who asks. Add `private:true` to show it **only to you** (an invisible / ephemeral reply) —
  handy for checking it without posting in the channel.
- **Manage (editors):** `/faqedit add question: answer:`, `/faqedit remove question:` and
  `/faqedit edit question: [answer:] [new_question:]` manage entries right from Discord (the question name
  autocompletes). `/faqedit dashboard` opens the web editor.
- **Visual editor:** the dashboard's **❓ FAQ** page is a **click-to-edit** editor — you edit the FAQ right on
  a live Discord-style preview. Click the title, intro or any question / answer to change it; pick the embed
  colour; reorder, duplicate or remove questions. A sticky toolbar formats the selected text (bold, italic,
  underline, strike, headings, lists, quote, code, spoiler, link) and there's an emoji picker; `@users`,
  `#channels` and `:server emojis:` autocomplete as you type. Answers support full markdown. A **Divider lines**
  toggle (on by default) draws a thin rule between questions so they don't run together. It's **phone-friendly**
  (sticky bottom Save/Post bar, scrollable toolbar, big tap targets).
- **JSON:** a **📝 JSON** mode edits the whole FAQ as JSON and imports a file — handy for pasting a list in or
  moving it between servers (`{ "title": "…", "intro": "…", "color": "#5865f2", "items": [ { "q": "…", "a": "…" } ] }`).
- **Post from the dashboard:** a channel picker + **🚀 Post** saves and posts in one go, so the posted embed
  and `/faq` stay in sync.
- **Who:** posting is open to everyone; managing (the `/faqedit` commands and the dashboard page) is for
  **guide editors** (the same editor roles as `/guide`) and admins, who can reach the page from the Guides
  page too (**❓ Edit the FAQ →**).

### Cat Gunner leaderboards (`/catgunner`, dashboard **🏆 Cat Gunner** tab — bot owner only)
Live PlayFab leaderboards for the game **Cat Gunner**, posted as auto-updating Discord embeds.
- **Layout:** one category with three channels — **English / Korean / Japanese** — each holding a board per
  mode. **Main Stage sits at the bottom** (seen first), above it Boss, Monster Hunt, Raid.
- **Updates:** every **2 hours**, each board refreshes ~**10s apart**, cycling per language (Main Stage →
  Boss → Monster Hunt → Raid) then on to the next language. A live "🔄 Updating in …" countdown ticks down
  on its own (Discord relative timestamp).
- **Pagination:** each board shows the top 10 with `« ‹ 1-10 › »` buttons through the top 100 (10 pages);
  clicking flips the shared message and it resets to the top 10 on each refresh.
- **Dashboard tab:** link the PlayFab login (email + password — the password is **encrypted at rest** with a
  key derived from the bot token, so no new host secret is needed, and it's never shown again), name the
  category and channels, and style each board (title, emoji, colour) with a live preview. Enable / disable /
  refresh from there or with `/catgunner`.
- **Access:** bot owner only (the command and the dashboard tab). The PlayFab client is **read-only** — it
  only reads leaderboards, never writes. The bot needs **Manage Channels** to build the category/channels.

### Applications (dashboard **🗂️ Applications** page)
Apply-for-a-role forms — e.g. "Apply for Guide Editor" — similar to tickets but fully customizable.
- **Panel:** a message with an **Apply** button in any channel. Text, title, description, colour, image,
  thumbnail, footer and button label / emoji / colour are all yours; saving updates it in place.
- **Questions:** up to 5 per form (Discord's pop-up limit), each short or paragraph, required or optional,
  with a placeholder and min / max length.
- **Requirements:** minimum **level**, **account age**, **days in the server**, a required **role**, no
  applying for a role you already have, one pending application at a time, and a **re-apply cooldown** after
  a denial (default 72h). Members who don't qualify are told exactly why.
- **Review:** applications post in a review channel (optionally pinging roles) with **Approve / Deny**.
  Reviewers are roles you pick (plus Manage Server). Approving can give a role; denying asks for an optional
  reason. The applicant is DMed the decision (customizable approve / deny messages with `{form}` / `{server}`).
- Up to 25 forms per server, each open or closed; the dashboard lists every application with its answers.

### Calculator (`/calculate`, settings on dashboard **Engagement → 🧮 Calculator**)
- `/calculate` opens a private panel: pick **🐾 Pets**, **🔫 Guns** or **🐟 Fish**, press a rarity button
  (**D → C → B → A → S → SS → SSS → X → XX → XXX → Z → ZZ → ZZZ**) and type how many you **own**, switch to
  **🎯 Goal** and type how many you **want**, then press **🧮 Calculate**. Numbers are saved per member.
- 2 of a rarity merge into 1 of the next (a rarity is worth 2× the one below). Owned exact matches count
  first, spare higher ones cover lower goals, and lower ones are merged before buying the rest as D.
- **Pets / guns:** the D summons needed and what they cost (default **100 Pet Gems or Diamonds** per D).
- **Fish** come from draws: **5 free draws a day** (D 60% · C 30% · B 10%) and **epic draws for 200
  Diamonds** (C 60% · B 30% · A 10%). Results show **best / average / worst luck** in epic draws and
  Diamonds, or days of free draws.
- The result is shown in the panel and **DMed** to the member.
- **Everything is configurable per server:** each calculator's on/off, emoji, name and plural; the cost of
  one D and the currencies (pets / guns); free draws per day, epic draw cost and currency, and the % odds of
  every rarity for both draws (fish, checked to total 100%, with a live average-value summary).
  **↺ Defaults** resets it.

### Server Stats channels (`/serverstats …` or dashboard **Overview → Server Stats**)
- View-only **voice channels** pinned at the top of the server (under a 📊 Server Stats category) whose
  names show live counts. Members can **see** them but can't join or type.
- Pick any of: **👥 Members · 🟢 Online · 🚀 Boosts · 📈 Total XP · 🎭 Roles · 💬 Channels** — each is its
  own channel and toggleable. The online count uses the server's approximate presence count, so it needs
  no privileged intent.
- Names refresh **every ~30 minutes** (channel renames are rate-limited, so this is the safe cadence),
  with a first pass shortly after the bot starts. `/serverstats refresh` updates them on demand.
- `/serverstats setup` creates them, `stat` shows/hides one, `refresh` updates now, `remove` deletes
  them all. Needs **Manage Channels**.

### Music / radio (`/music …` or dashboard **Community → Music**)
- Plays **Lofi / chill internet radio** in a voice channel — deliberately a radio player, not a
  YouTube bot, so it's **light, free and ToS-safe** and won't strain the free-tier host. Built-in
  stations: Lofi, chill, ambient, vocal chill, synthwave and nu-jazz; admins can add their own stream
  URLs. The bot needs **Connect** + **Speak** in the voice channel (plus `ffmpeg`, which ships as an
  optional dependency).
- `/music play [station]` joins your voice channel and plays; `/music skip` switches to the next
  station; `/music stop` leaves; `/music nowplaying`, `/music stations`, `/music volume`.
  `/music config` (Manage Server) toggles it and sets a DJ role / default volume.
- **Configurable** on the dashboard: on/off, which **command channels** `/music` works in, which
  **voice channels** it may join, a **DJ role** (only they control it, admins always can), default
  volume and extra stations. It leaves a voice channel automatically once everyone else has left.

### Booster perks (`/perks` or dashboard **Leveling → Booster perks**)
Server boosters get, by default:
- 🎲 **+5 gambles a day** on top of the daily gamble limit.
- 🎁 **+2 entries in every timed giveaway** (their best bonus counts if they also have a bonus role).
- 📦 **100 XP every day, automatically**, sent just after midnight UTC. Optionally announced in a
  channel, without pings.
- 💝 **A 500 XP thank-you package** when they boost, with a DM listing their perks. Once per 30 days,
  so unboosting and reboosting can't farm it.

`/perks show` lists them for anyone. `/perks config` (Manage Server) or the dashboard changes every
amount, the announcement channel, or turns them off.

### Daily streaks (`/daily`)
- Claim XP once per UTC day. Consecutive days add a streak bonus (default +10/day, capped at
  +200) and a milestone bonus every 7 days (+250). Configure it on Leveling → 🔥 Daily streaks.
- The streak shows on `/levels rank`. Claims go through normal XP, so role rewards and level
  colors apply.

### Server Settings (dashboard, admins only)
- **Mod access:** pick moderator roles and which pages they can use (e.g. Log viewer and
  Leaderboard only). Mods see a limited dashboard; everything else is hidden and blocked by the API.
- **Bot alerts:** a staff channel where LoofaryBot reports problems it can't fix itself (missing
  permissions, a role above the bot, a deleted channel, errors). Repeats are grouped.
- **Change history:** every dashboard change, who made it (admin or mod) and when — kept 180 days.
- **Backups:** automatic daily backups (last 7) plus manual ones, each with settings and member XP.
  Download any backup, restore it (XP optional), or export/import settings as a JSON file. A safety
  backup is taken before every import or restore.

### Member data
- When someone leaves, their XP/level/rank card, reminders in that server and entries in running
  giveaways are deleted, so they drop off the leaderboard. Anyone who left while the bot was
  offline is cleaned up on the next startup. Anonymous join/leave counts are kept for the charts.

### Web Dashboard
- **Everything works from both places.** Anything a slash command manages can also be done on the
  dashboard, using the same code:
  - **Giveaways:** start timed giveaways or first-to-click drops with every `/loof` option (channel,
    duration, winners, ping, color, button emoji, description, role/days/level requirements) and a
    live preview. Running ones can be edited (including a new end time), ended early, rerolled or deleted.
  - **Reaction Roles:** build role panels (buttons, multi-pick or single-pick dropdown) with a live
    preview, then edit or delete them.
  - **Polls & Reminders:** post polls (anonymous, multiple choice, auto-close) and see live results,
    then close them. Schedule or cancel channel reminders.
  - **Moderation:** lock or unlock a channel or the whole server, and purge messages (optionally from
    one member).
  - **Leaderboard → Adjust a member's XP:** give, take or reset XP (`/levels givexp · takexp · resetxp`).
  - Each of these can be given to dashboard moderators under Server Settings, and every action is
    recorded in the change history.
- **Tools** in the sidebar open the separate pages: **Embed Builder, Guides, Applications, Bot Chat**.
- **Commands page:** every command (and the buttons members press, e.g. Apply), filterable by everyone /
  staff, click to copy, with **Open page →** links. `/loof help` in Discord uses the same list.
- **Home page:** open to everyone without logging in. It lists the features, live bot stats, an
  **Add to Discord** button and every command members can use (searchable, click to copy).
- **Server picker:** a searchable card grid of your servers with admin/moderator badges. It also
  lists servers you manage that don't have the bot yet, each with a one-click invite.
- Every module has an on/off switch — in the sidebar, on its Overview card and in its page header.
- Module pages are split into sub-tabs (e.g. Leveling: XP & speed · Role rewards · Multipliers ·
  Level-up messages · Rank cards) with a sticky **Save changes** bar.
- Every text field the bot sends (welcome message/embed, honeypot trap message) supports the same
  `@member`, `@role`, `#channel` and `:emoji:` autocomplete as the Embed Builder.
- Sidebar navigation with module on/off status, a search bar that jumps to any settings page or
  command, and a **Sun / Moon** switch for light or dark theme (remembered per browser).
- Visit the deployed URL → **Login with Discord** → pick a server where you have
  Manage Server/Administrator permission and the bot is present.
- Configure the honeypot (including its disguise), leveling (role rewards, multipliers, level-up
  channel, rank card access), XP gambling and server logs without slash commands.
- **Embed Builder**: a Discohook-style editor for messages with up to 10 embeds, each with
  author, title and link, description, color, up to 25 fields, image, thumbnail, footer and
  timestamp. The live preview matches Discord's layout, including inline fields (3 per row, or
  2 next to a thumbnail) and headings, quotes, lists, spoilers and links. Fields and embeds can
  be reordered and duplicated; each embed shows a live 6,000-character counter.
  - **Forum channels:** forums are listed under "Forums" in the channel picker. Sending to one
    creates a new forum post with your message as its first post. You give it a title and pick
    its tags (up to 5, at least one if the forum requires tags). LoofaryBot needs Create Posts and
    Embed Links there. The post's link works with **Edit a bot message**, so you can fix it later.
  - **Templates are saved in Discord's own JSON format** (`{ content, embeds }`), so they move
    freely between LoofaryBot, Discohook and webhooks. Older templates are converted when loaded.
  - **Import:** paste JSON or pick a file. Accepted: Discohook's JSON editor, a Discohook backup
    file (every message becomes a template), a webhook payload, a single embed, an old Discohook
    `?data=` share link, or a LoofaryBot export. Imported messages can be opened in the editor or
    saved as templates. Name clashes are renamed unless **Overwrite** is on.
  - **Export:** download or copy the current message's JSON, or download every template at once.
  - **JSON editor:** a collapsible panel under the builder shows the current message as live,
    editable JSON (Discord / Discohook format). It stays in sync as you edit above; type or paste
    JSON and press **Apply** to push it back into the builder. **Format** pretty-prints and
    **Copy** copies it. Invalid JSON or an over-limit embed is reported inline and leaves the
    builder untouched.
  - **Clear all** starts a new message from scratch. Drafts autosave in your browser and come
    back after a refresh. <kbd>Ctrl</kbd>+<kbd>S</kbd> saves the loaded template.
  - **Edit a bot message:** paste a message link to update something LoofaryBot already posted,
    or copy any message in the server into the editor.
- **Bot Chat** (💬 icon in the dashboard top bar): talk through LoofaryBot in any channel, with a
  short live feed of that channel's recent messages (refreshes every few seconds) and a reply button
  on each message. Plain messages only — to keep it from being a mass-ping tool, @everyone/@here and
  role pings are stripped (use the Embed Builder for announcements). Every message is saved to
  Change history. Admins have it; moderators can be given the "Bot Chat" page in Server Settings.

## 7. Staying inside the free tiers

LoofaryBot is built to run for a long time on **MongoDB Atlas M0** (512 MB storage, ~100
operations/second) and **Render's free web service** (512 MB RAM):
- **Database size:**
  - Log history has a time limit *and* a per-server entry cap (above).
  - Finished drops, polls, giveaways and old ticket transcripts are cleaned up.
  - Old backups are pruned (7 daily and 10 others per server).
  - Dashboard change history expires after 180 days.
  - An hourly **watchdog** checks the database size. Past **75% of 512 MB** it trims harder, stores
    only moderation logs until there's room again (the Discord log channel still gets everything),
    and posts one alert a day in the bot-alerts channel.
  - **Logs → Settings → Storage** shows the database and memory usage against the free limits.
- **Database load:**
  - Server settings are cached for up to 30 seconds on the chat path. Any change from the dashboard
    or a command clears the cache immediately.
  - Chat XP skips re-reading records it just wrote.
  - Together these take a chat message from ~5 database operations to ~2.
  - The connection pool is capped at 10.
- **Database blips:** the M0 cluster occasionally drops an idle connection; Mongoose reconnects on its
  own within seconds. To keep a brief gap from showing as a command that "did not respond", a query
  made during the gap **fails fast** (2.5 s, inside Discord's 3 s window) so the command replies with a
  retry-able *"the database is catching its breath"* message instead of silently timing out, and a
  keep-alive ping every few minutes makes the drop less likely in the first place. If it keeps
  happening, check **Network Access → `0.0.0.0/0`** in Atlas (Render's IPs change on redeploys).
- **Memory:**
  - Discord's message cache is limited to 100 messages per channel, and messages older than 6 hours
    are swept hourly.
  - Presences aren't cached.
  - All in-memory helpers (spam tracking, cooldowns, caches) are size-limited and cleaned up.
- **Uptime:** keep UptimeRobot pinging `/health` so the free instance doesn't sleep. One service
  running 24/7 uses ~744 of Render's 750 free hours a month, so don't run a second free service on
  the same account.
- **If you upgrade:** set `DB_STORAGE_LIMIT_MB`, `RAM_LIMIT_MB` or `LOG_MAX_ENTRIES` to match the new plan.

See **[TESTING.md](TESTING.md)** for a step-by-step checklist to verify everything after deploying.

## 8. Tests

```bash
npm install
npm test                # every test file (about 40 seconds)
npm test -- tickets     # only files whose name contains "tickets"
```

The tests in `test/` run each feature's real code against stubbed Discord objects and an in-memory
stand-in for MongoDB, so they need no bot token, database or network. MongoDB update pipelines are
evaluated with [mingo](https://github.com/kofrasa/mingo) (a dev dependency), so the actual `$cond`,
`$ifNull`, `$max`… operators are exercised. Each file runs in its own process; any database call a
test didn't stub fails immediately instead of hanging.

## 9. Notes & Limitations

- Dashboard logins are stored in MongoDB (`web_sessions`), so they survive redeploys. Keep
  `SESSION_SECRET` set to the same long random value — changing it logs everyone out.
- Redeploys and restarts settle open gambling games: winnings are cashed out, otherwise the bet
  is refunded (blackjack hands are always refunded). A crash is caught up on the next startup —
  the bet is refunded and the player is told in the channel.
- Render's free tier has an ephemeral filesystem — this is exactly why giveaways, honeypot
  counts, and level data all live in MongoDB Atlas rather than local files.
