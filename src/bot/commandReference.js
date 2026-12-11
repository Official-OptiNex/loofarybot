// Single source of truth for every slash command, grouped the same way as the dashboard.
// Used by /loof help, the dashboard's Commands page and its search bar — kept separate from the
// SlashCommandBuilder definitions so the web side doesn't import discord.js command internals.
//
// perm: who can use it (null = everyone — these are also listed on the public home page).
// tab: the dashboard page for that module, if any.
module.exports = [
  {
    id: 'giveaways',
    group: 'Giveaways',
    icon: '🎁',
    blurb: 'Timed giveaways and first-to-click drops, with optional entry requirements.',
    tab: 'giveaways',
    commands: [
      { usage: '/loof create', perm: 'Admin', description: 'Set up a giveaway or drop in a form — type, channel, look, requirements, ping — with a live preview.' },
      { usage: '/loof start', perm: 'Admin', description: 'Start a timed giveaway or a drop right away — requirements and role bonus entries included.' },
      { usage: '/loof drop', perm: 'Admin', description: 'First-to-click drop — the first N people to press Claim win instantly.' },
      { usage: '/loof edit', perm: 'Admin', description: 'Change the prize, winners, end time, description, color or emoji of a running giveaway.' },
      { usage: '/loof requirements', perm: 'Admin', description: 'Restrict entry by roles (any-of, all-of or blocked), days in the server, or an XP level.' },
      { usage: '/loof end', perm: 'Admin', description: 'End a giveaway early and draw winners now.' },
      { usage: '/loof reroll', perm: 'Admin', description: 'Draw a new winner for an ended giveaway.' },
      { usage: '/loof delete', perm: 'Admin', description: 'Delete a giveaway and its message.' },
      { usage: '/loof entries', perm: 'Admin', description: 'See who entered a giveaway, with bonus entries and winners.' },
      { usage: '/loof list', perm: 'Admin', description: 'Running giveaways (with entries and jump links) and recently ended ones.' },
      { usage: '/loof servers · invite · leave', perm: 'Bot owner', description: 'List every server the bot is in (name, ID, members, owner) to spot one you didn’t add, make a one-time (1 use · 1h) invite to a server or all of them, and leave a server by ID.' },
      { usage: '/loof protectxp', perm: 'Bot owner', description: 'Lock (or unlock) a member’s XP so server admins can’t take or reset it — globally. Voluntary XP loss (gambling, pot) still works. Admins who try get a public “cursed with forever-growing XP” message.' }
    ]
  },
  {
    id: 'leveling',
    group: 'Leveling',
    icon: '📈',
    blurb: 'Members earn XP for chatting, level up, and unlock role rewards.',
    tab: 'leveling',
    commands: [
      { usage: '/daily', perm: null, description: 'Claim daily XP — consecutive days build a streak for bigger rewards.' },
      { usage: '/idle play · start · stop · daily', perm: null, description: 'The Bubble Factory idle game (no gambling): make 🫧 over time, collect (with a 💎 Golden Bubble chance), claim a 🎁 daily streak bonus, upgrade, cash out to XP, and optionally ✨ Rebirth for permanent power.' },
      { usage: '/idle stats [player]', perm: null, description: 'A detailed read-out of a factory — bank, pending, lifetime, production, storage, prestige, perks, upgrades and daily streak — for yourself or another member.' },
      { usage: '/idle top · help', perm: null, description: 'The factory leaderboard, paginated with ◀️ ▶️ buttons and flippable between 🫧 Lifetime, ✨ Rebirths and 🔥 Streaks boards — plus a guide to how the Bubble Factory works.' },
      { usage: '/idle admin', perm: 'Manage Server', description: 'Everything is configurable: toggle the game, give/take/reset bubbles, tune upgrades, Rebirth (optional), the 🎁 daily bonus, the 💎 Golden Bubble, and grant ⭐ Stars / set a rebirth level — in-server or on the dashboard.' },
      { usage: '/xpdrop setup', perm: 'Manage Server', description: 'Random XP drops in chat — pick channels, XP range and how often; first to click wins.' },
      { usage: '/xpdrop now · status · toggle', perm: 'Manage Server', description: 'Drop one right now, see recent winners and the next drop, or turn drops on/off.' },
      { usage: '/perks show', perm: null, description: 'What server boosters get: extra gambles, giveaway entries, a daily XP drop and a thank-you package.' },
      { usage: '/perks config', perm: 'Manage Server', description: 'Change the booster perks and where drops are announced.' },
      { usage: '/levels rank', perm: null, description: "See your (or someone's) level, XP and server rank." },
      { usage: '/levels leaderboard', perm: null, description: 'The server XP leaderboard.' },
      { usage: '/levels card', perm: null, description: 'Customize your rank card color, background and tagline.' },
      { usage: '/levels xpconfig_show', perm: null, description: 'Show how XP is earned on this server.' },
      { usage: '/levels setrole', perm: 'Admin', description: 'Grant a role automatically at a level.' },
      { usage: '/levels removerole', perm: 'Admin', description: 'Remove a level role reward.' },
      { usage: '/levels colorroles setup', perm: 'Admin', description: 'Name-color roles every N levels — on/off, tiers and placement.' },
      { usage: '/levels colorroles set · color · reset', perm: 'Admin', description: 'Use your own role for a tier, recolor a tier, or reset it.' },
      { usage: '/levels colorroles list · sync', perm: 'Admin', description: 'See every tier, or give all members their color now.' },
      { usage: '/levels multiplier add · remove · list', perm: 'Admin', description: 'Bonus (or reduced) XP in specific channels or for roles.' },
      { usage: '/levels givexp · takexp · resetxp', perm: 'Admin', description: "Reward, penalize or reset a member's XP." },
      { usage: '/levels xpconfig', perm: 'Admin', description: 'Tune XP per message, cooldown and level curve.' },
      { usage: '/levels announcechannel', perm: 'Admin', description: 'Where level-up messages are posted.' },
      { usage: '/levels cardaccess', perm: 'Admin', description: 'Make rank card customization a booster perk.' },
      { usage: '/levels toggle', perm: 'Admin', description: 'Turn XP gain on or off.' }
    ]
  },
  {
    id: 'gambling',
    group: 'XP Gambling',
    icon: '🎰',
    blurb: 'Bet XP on games of chance. Every game shows your updated balance.',
    tab: 'gambling',
    commands: [
      { usage: '/pot view · history · entrants', perm: null, description: "The Daily XP Pot: today's gambling losses, the top contributors, the draw time, who's entered (and who's close), and recent winners." },
      { usage: '/pot setup · look · toggle', perm: 'Manage Server', description: 'Where and when the pot is drawn, who counts as active, the top prize and number of winners, and how its embed looks.' },
      { usage: '/pot draw · preview', perm: 'Manage Server', description: "Post today's pot now and draw it after the countdown, or preview the embed." },
      { usage: '/gamble coinflip', perm: null, description: 'Heads or tails — win about double your bet.' },
      { usage: '/gamble dice', perm: null, description: 'Roll 0–100 under or over a target you pick — lower chance, bigger payout.' },
      { usage: '/gamble limbo', perm: null, description: 'Pick a target multiplier (1.01x–1000x); win it if the result reaches it.' },
      { usage: '/gamble blackjack', perm: null, description: 'Beat the dealer to 21 — hit, stand or double down.' },
      { usage: '/gamble mines', perm: null, description: '5×5 minefield: reveal gems, avoid mines, cash out any time.' },
      { usage: '/gamble highlow', perm: null, description: 'Call higher or lower to build a multiplier, then cash out.' },
      { usage: '/gamble stats', perm: null, description: 'Your games, win rate, net XP, biggest win and streaks — or the server’s top players.' },
      { usage: '/gamble info', perm: null, description: 'Payouts, limits, and how many plays and how much XP you have left today.' },
      { usage: '/gamble resume', perm: null, description: 'Dismissed your private game buttons? Get them back.' },
      { usage: '/gamble sync', perm: null, description: "Stuck? End your game now and get back XP from games that didn't finish (admins: everyone:true)." },
      { usage: '/gamble config', perm: 'Admin', description: 'Enable gambling; set the house edge, bet limits, daily plays, daily win limit and channel.' }
    ]
  },
  {
    id: 'alerts',
    group: 'Creator Alerts',
    icon: '📡',
    blurb: 'Twitch go-live and YouTube upload alerts with custom embeds and pings.',
    tab: 'alerts',
    commands: [
      { usage: '/alerts add', perm: 'Manage Server', description: 'Paste any twitch.tv or YouTube link to follow it and pick where alerts go.' },
      { usage: '/alerts list', perm: 'Manage Server', description: 'Every followed channel and whether it is live.' },
      { usage: '/alerts test', perm: 'Manage Server', description: 'Post a sample alert (no one is pinged).' },
      { usage: '/alerts remove', perm: 'Manage Server', description: 'Stop following a channel.' }
    ]
  },
  {
    id: 'honeypot',
    group: 'Honeypot',
    icon: '🍯',
    blurb: 'A trap channel that instantly removes raid bots and compromised accounts.',
    tab: 'honeypot',
    commands: [
      { usage: '/honeypot setup', perm: 'Admin', description: 'Turn a channel into the trap and post its message.' },
      { usage: '/honeypot action', perm: 'Admin', description: 'Choose the punishment: kick, soft ban or ban.' },
      { usage: '/honeypot embed', perm: 'Admin', description: 'Disguise the trap message (title, text, color, image).' },
      { usage: '/honeypot embed_reset', perm: 'Admin', description: 'Restore the default trap message.' },
      { usage: '/honeypot dm', perm: 'Admin', description: 'DM caught members why they were removed and how to secure their account.' },
      { usage: '/honeypot toggle', perm: 'Admin', description: 'Pause or resume the trap.' },
      { usage: '/honeypot status', perm: 'Admin', description: 'Current setup and catch counts.' }
    ]
  },
  {
    id: 'moderation',
    group: 'Moderation & Logs',
    icon: '🛡️',
    blurb: 'Warnings, timeouts, kicks and bans with a case history, plus logs, lockdowns and cleanup tools.',
    tab: 'moderation',
    commands: [
      { usage: '/automod toggle · rule', perm: 'Manage Server', description: 'Spam protection: floods, repeated messages, text walls, mass mentions, invites, unsafe/scam links (plus optional link and caps spam).' },
      { usage: '/automod links · checklink', perm: 'Manage Server', description: 'Link safety: block unsafe links only or allow only approved sites, approved/blocked lists, and test what happens to a link.' },
      { usage: '/automod punishment · exempt · status', perm: 'Manage Server', description: 'Warnings before the mute (default 2, then 1 hour), roles/channels that skip it, and recent catches.' },
      { usage: '/logs set', perm: 'Manage Server', description: 'Choose the channel that receives server logs.' },
      { usage: '/logs toggle', perm: 'Manage Server', description: 'Switch individual log types on or off — messages, members, bans, channels, roles, threads, invites, emoji, server settings, commands and more.' },
      { usage: '/logs enable · disable', perm: 'Manage Server', description: 'Turn the whole logging module on or off.' },
      { usage: '/logs status', perm: 'Manage Server', description: 'Show the logging setup.' },
      { usage: '/warn', perm: 'Timeout Members', description: 'Warn a member (DM’d with the reason; can trigger automatic escalation).' },
      { usage: '/timeout · /untimeout', perm: 'Timeout Members', description: 'Time a member out for up to 28 days, or lift it.' },
      { usage: '/kick', perm: 'Kick Members', description: 'Kick a member, with a reason recorded as a case.' },
      { usage: '/ban · /unban', perm: 'Ban Members', description: 'Ban (optionally temporarily, even by user ID) or unban.' },
      { usage: '/cases user · recent · view', perm: 'Timeout Members', description: 'Moderation history for a member or the whole server.' },
      { usage: '/cases reason · revoke · delete', perm: 'Timeout Members', description: 'Edit a case, revoke a warning, or delete a case.' },
      { usage: '/cases escalation add · remove · list', perm: 'Manage Server', description: 'Automatic timeout / kick / ban at N warnings.' },
      { usage: '/cases dm', perm: 'Manage Server', description: 'DM members when they’re warned, timed out, kicked or banned (on/off).' },
      { usage: '/slowmode', perm: 'Manage Channels', description: 'Set or turn off a channel’s slowmode.' },
      { usage: '/lockdown', perm: 'Manage Channels', description: 'Stop non-staff from talking in a channel or the whole server.' },
      { usage: '/unlockdown', perm: 'Manage Channels', description: 'Lift a lockdown and restore the original permissions.' },
      { usage: '/purge', perm: 'Manage Messages', description: 'Bulk-delete recent messages, optionally from one user.' },
      { usage: '/mediaonly add · remove · list', perm: 'Manage Channels', description: 'Make channels media-only — text-only posts are removed; optional comment threads.' }
    ]
  },
  {
    id: 'shop',
    group: 'XP Shop',
    icon: '🛍️',
    blurb: 'Spend XP on fun extras — auto-reacts, XP boosts, extra gambles, nickname tags, custom badges, roles and collectibles.',
    tab: 'shop',
    commands: [
      { usage: '/shop view', perm: null, description: 'Browse the shop and buy something from a menu.' },
      { usage: '/shop buy', perm: null, description: 'Buy an item straight away (autocompletes). For the Nickname item, add name: to set your server nickname.' },
      { usage: '/shop inventory', perm: null, description: 'What you (or someone else) own.' },
      { usage: '/shop toggle', perm: null, description: 'Switch an item on or off — auto-react, nickname tag, badge, roles.' },
      { usage: '/shop customize', perm: null, description: 'Make it yours: your emoji, badge title and badge color.' }
    ]
  },
  {
    id: 'engagement',
    group: 'Engagement',
    icon: '✨',
    blurb: 'Birthdays, a counting game and a starboard — set them up once and they run themselves.',
    tab: 'engagement',
    commands: [
      { usage: '/birthday set · remove', perm: null, description: 'Save (or forget) your birthday — month and day, no year.' },
      { usage: '/birthday view · upcoming', perm: null, description: "Someone's birthday, or whose birthdays are coming up next." },
      { usage: '/birthday setup · toggle', perm: 'Manage Server', description: 'Where birthday wishes go, the post time, an optional role for the day and an XP gift.' },
      { usage: '/counting setup · toggle', perm: 'Manage Server', description: 'A counting game channel — ✅ for each right number, a wrong one resets. Full maths allowed (PEMDAS, 3², 2(3), 5!, √, nCr, ∑/∏/∫, even **bold** numbers); maths it can’t fully read gets ❓ instead of a reset. Grief protection: numbers-only, double-counts deleted (not a reset), deletes/edits re-posted, and slowmode.' },
      { usage: '/counting goals', perm: 'Manage Server', description: 'Secret goals: every N numbers (default 15) everyone who has counted in the current run gets XP — 100 for the first goal, +50 for each next one, with bonus numbers (e.g. every 100 → +250) paying extra. A wrong number resets the run and its ladder. Members aren’t told where the goals are; bonuses and the announcement are on the dashboard.' },
      { usage: '/counting set · status', perm: 'Manage Server', description: 'Fix the count after an unfair reset, or see the next number, best run, settings and resets.' },
      { usage: '/counting ban · unban', perm: 'Manage Server', description: 'Block a member from the counting channel (optionally for a set time like 2h / 7d). Automatically creates a 🔇 Counting Banned role, denies it Send Messages in the channel, and applies/removes it; timed bans lift themselves.' },
      { usage: '/starboard setup · toggle', perm: 'Manage Server', description: 'Repost messages that get enough ⭐ (or your emoji) in a starboard channel.' },
      { usage: '/starboard ignore · top', perm: 'Manage Server', description: "Keep a channel off the starboard, or see the most-starred messages." }
    ]
  },
  {
    id: 'tickets',
    group: 'Tickets',
    icon: '🎫',
    blurb: 'Private support channels opened from a panel button, with claim, ping, transcripts and DM on close.',
    tab: 'tickets',
    commands: [
      { usage: '/ticket setup', perm: 'Manage Server', description: 'Pick the panel channel, category, support roles, names and look — then post the panel.' },
      { usage: '/ticket panel', perm: 'Manage Server', description: 'Re-post the ticket panel (or update it after changes).' },
      { usage: '/ticket toggle', perm: 'Manage Server', description: 'Turn the ticket system on or off.' },
      { usage: '/ticket close', perm: null, description: 'Close the ticket you’re in (the member who opened it or support), with an optional reason.' },
      { usage: '/ticket claim', perm: 'Support', description: 'Claim a ticket so others know you’re on it (again to unclaim).' },
      { usage: '/ticket add · remove', perm: 'Support', description: 'Let another member see a ticket, or remove them.' },
      { usage: '/ticket rename', perm: 'Support', description: 'Rename the ticket channel.' },
      { usage: '/ticket list', perm: 'Support', description: 'All open tickets, who opened them and who claimed them.' }
    ]
  },
  {
    id: 'calculator',
    group: 'Calculator',
    icon: '🧮',
    blurb: 'Upgrade calculators for pets, guns and fish — what you own, what you want, and what it costs. Names, costs, currencies and fish odds are set per server on the dashboard.',
    tab: 'engagement',
    commands: [
      { usage: '/calculate', perm: null, description: 'Pick 🐾 Pets, 🔫 Guns or 🐟 Fish, then press a rarity (D → ZZZ) and type how many you own, switch to 🎯 Goal for how many you want, and press 🧮 Calculate. Counts what you own (2 of a rarity merge into 1 of the next) and shows the D summons and Pet Gems / Diamonds needed (fish: epic draws ≈ Diamonds, or days of free draws, from the draw odds) — also DMed to you. Your numbers are saved.' }
    ]
  },
  {
    id: 'guides',
    group: 'Guides',
    icon: '📖',
    blurb: 'A server guide library — forum posts the bot owns, with a pinned auto-updating index. Rich editing on the dashboard.',
    page: 'guides',
    commands: [
      { usage: '/guide view · list · search', perm: null, description: 'Browse the guides — open one, list them (optionally by tag), or search titles and content.' },
      { usage: '/guide create · edit · delete', perm: 'Guide editor', description: 'Editors manage guides. `create`/`edit` hand off to the web editor (dashboard Guides page); each guide is a forum post that edits in place.' },
      { usage: '/guide setup', perm: 'Manage Server', description: 'Pick the forum channel, add an editor role, and auto-create a private #guide-editors channel. Also sets up the pinned 📖 Guides Index.' },
      { usage: '/guide editor_add · editor_remove · legend', perm: 'Manage Server', description: 'Add/remove guide-editor roles (they get dashboard access to the Guides page only), or rebuild the index. Admins can bulk-import guides from JSON on the dashboard.' },
      { usage: 'Approve · Reject buttons', perm: 'Manage Server', description: 'Guide editors’ new guides and deletions (and edits, if switched on) wait for an admin: requests post in the guide editors channel with Approve / Reject (with a note), and the editor is DMed the decision. Choose what needs approval on the dashboard Guides page.' }
    ]
  },
  {
    id: 'faq',
    group: 'FAQ',
    icon: '❓',
    blurb: 'A list of question → answer entries the bot renders into an embed. Anyone can post it; editors manage it with a click-to-edit visual editor.',
    page: 'faq',
    commands: [
      { usage: '/faq', perm: null, description: 'Post the server FAQ in this channel — anyone can use it.' },
      { usage: '/faqedit dashboard', perm: 'Guide editor', description: 'Open the dashboard FAQ editor: click-to-edit the live Discord preview, set the title / intro / colour, reorder questions, with markdown and @/#/: autocomplete, plus JSON import / export.' },
      { usage: '/faqedit add · remove · edit', perm: 'Guide editor', description: 'Quickly manage questions from Discord: add a question + answer, remove one, or edit a question or its answer (question name autocompletes).' }
    ]
  },
  {
    id: 'autoreplies',
    group: 'Auto-Replies',
    icon: '💬',
    blurb: 'Watch every channel for keywords and reply automatically — text or a rich embed, with channel/role exclusions.',
    page: 'autoreplies',
    commands: [
      { usage: '/autoreply add', perm: 'Manage Server', description: 'Add a keyword → response trigger (watches all channels). Match whole word / contains / exact / starts-with / regex; `require_all` fires only when every keyword is present (great for questions like “what are the codes to redeem?”); options for case, reply-vs-send, delete-the-message, and {user}/{server}/{channel} placeholders.' },
      { usage: '/autoreply exclude', perm: 'Manage Server', description: 'Add or remove a channel or role exclusion on a trigger (members with an excluded role, or messages in an excluded channel, don’t trigger it).' },
      { usage: '/autoreply list · toggle · remove', perm: 'Manage Server', description: 'See all triggers, turn one on/off, or delete it.' },
      { usage: '/autoreply settings', perm: 'Manage Server', description: 'Master on/off switch, the per-channel anti-spam cooldown, and a `maxlevel` so auto-replies only fire for members under that XP level (e.g. 3 = levels 0–2; 0 = everyone). Rich embed responses are edited on the dashboard Auto-Replies page.' }
    ]
  },
  {
    id: 'applications',
    group: 'Applications',
    icon: '🗂️',
    blurb: 'Apply-for-a-role forms (e.g. Guide Editor): an Apply button, your questions, requirements, and a review channel with Approve / Deny.',
    page: 'applications',
    commands: [
      { usage: 'Apply button', perm: null, description: 'Press Apply on an application panel, answer the questions (up to 5 per form) and submit. Forms can require a level, account age, days in the server or a role, with a cooldown before re-applying; you’re DMed the decision.' },
      { usage: 'Approve · Deny buttons', perm: 'Reviewer', description: 'Each application posts in the review channel (optionally pinging a role). Approve gives the role; Deny asks for an optional reason. Build forms, panels and requirements on the dashboard Applications page.' }
    ]
  },
  {
    id: 'roles',
    group: 'Roles',
    icon: '🎭',
    blurb: 'Automatic and self-assignable roles.',
    tab: 'reactionroles',
    commands: [
      { usage: '/autorole set', perm: 'Manage Roles', description: 'Role every new member gets on join.' },
      { usage: '/autorole sync', perm: 'Manage Roles', description: 'Give the auto-role to existing members missing it.' },
      { usage: '/autorole status · disable', perm: 'Manage Roles', description: 'Check or turn off auto-role.' },
      { usage: '/reactionrole create', perm: 'Manage Roles', description: 'Post a self-assign role panel (buttons or dropdown).' },
      { usage: '/reactionrole add · remove', perm: 'Manage Roles', description: 'Add or remove roles on a panel.' },
      { usage: '/reactionrole list · delete', perm: 'Manage Roles', description: 'List or delete role panels.' }
    ]
  },
  {
    id: 'welcome',
    group: 'Welcome & Goodbye',
    icon: '👋',
    blurb: 'Greet people who join (with an optional private “New here?” intro) and say goodbye to people who leave.',
    tab: 'welcome',
    commands: [
      { usage: '/welcome set · toggle · test · show', perm: 'Manage Server', description: 'Welcome channel and message, on/off, a test post and the current setup.' },
      { usage: '/welcome newmember', perm: 'Manage Server', description: 'The “New here?” button on the welcome message — new members press it for a private (“Only you can see this”) multi-embed intro. On/off, button text, emoji and color; design the message on the dashboard.' },
      { usage: '/welcome newmember_panel · newmember_preview', perm: 'Manage Server', description: 'Post (or update) a panel with the same button in any channel, or see the private message as a new member would.' },
      { usage: '/goodbye set · toggle · test · show', perm: 'Manage Server', description: 'The same for goodbye messages when someone leaves.' }
    ]
  },
  {
    id: 'community',
    group: 'Community',
    icon: '💬',
    blurb: 'Polls and reminders for everyone.',
    tab: 'community',
    commands: [
      { usage: '/poll create', perm: null, description: 'Button poll — public or anonymous, with an optional timer.' },
      { usage: '/poll end', perm: null, description: 'Close a poll early (creator or moderators).' },
      { usage: '/remind me', perm: null, description: 'DM yourself a reminder, e.g. in 2h or 1d12h.' },
      { usage: '/remind channel', perm: null, description: 'Post a reminder in a channel.' },
      { usage: '/remind list · cancel', perm: null, description: 'See or cancel your reminders.' },
      { usage: '/music play · skip · stop', perm: null, description: 'Play Lofi / chill radio in your voice channel, switch stations, or stop. Light, free, ToS-safe.' },
      { usage: '/music stations · nowplaying · volume', perm: null, description: 'Browse stations, see what’s playing, or set the volume.' },
      { usage: '/music config', perm: 'Manage Server', description: 'Turn music on/off, set a DJ role and default volume (full setup — channels & stations — on the dashboard).' }
    ]
  },
  {
    id: 'info',
    group: 'Info & Utility',
    icon: 'ℹ️',
    blurb: 'Lookups and bot info.',
    tab: null,
    commands: [
      { usage: '/loof help', perm: null, description: 'This help menu.' },
      { usage: '/loof ping', perm: null, description: "Bot latency." },
      { usage: '/serverinfo', perm: null, description: 'Server stats: members, boosts, channels and more.' },
      { usage: '/serverstats setup · stat · refresh · remove · status', perm: 'Manage Server', description: 'View-only channels pinned at the top of the server showing live counts (members, online, boosts, total server XP, roles, channels), refreshed every ~30 min.' },
      { usage: '/userinfo', perm: null, description: "A member's account age, join date and roles." },
      { usage: '/avatar', perm: null, description: "Someone's full-size avatar." },
      { usage: '/pat [part] [user]', perm: null, description: 'Pat a body part for a random cringy/cute reaction — pick from the list (head, ears, paws, snoot, …), a hyper-specific one (“left foot pinky toe”), or type your own; optionally @someone. One pat per minute each. 🫳🐾' },
      { usage: '/catgunner enable · disable · status · refresh', perm: 'Bot owner', description: 'Cat Gunner leaderboards: an auto-built category with English / Korean / Japanese channels, each with live, paginated Raid / Monster Hunt / Boss / Main Stage boards that refresh every 2 hours. Set the PlayFab login and styling on the dashboard’s 🏆 Cat Gunner tab.' }
    ]
  }
];
