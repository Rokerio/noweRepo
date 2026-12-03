-- IglaOTS Helper: Hunt HUD (knight + mag)
-- Tylko wyswietlanie, alarmy i opcjonalny awaryjny stop. Nie wlacza cavebota ani AFK.
-- Plik zapisz jako assistant_scripts/igla-hunt-hud.lua (UTF-8). Lua 5.1, API 1.52.
-- Pokazuje: HP/mana (kolor wg progow), exp/h, czas huntu, stamine, soul, paraliz, mana shield (mag),
-- przypomnienie o zmianie pierscienia/amuletu, alarm niskiego HP/many, opcjonalny awaryjny stop huntu.

local NS = "igla_hunt_hud_"

-- ---------- ustawienia (zapisywane w Storage) ----------
local DEFAULTS = {
  hpWarn = 55,        -- zolty od tylu % HP
  hpCrit = 35,        -- czerwony + alarm od tylu % HP
  manaWarn = 30,      -- alarm many (glownie mag)
  ringMinutes = 55,   -- przypomnienie o zmianie pierscienia/amuletu (0 = wylaczone)
  panicStop = false,  -- true: przy HP <= panicHp zatrzymaj Targeting/Spellcaster/Cavebot (healing zostaje)
  panicHp = 20,
  alarmCooldownS = 6, -- minimum sekund miedzy alarmami tego samego typu
}

local cfg = {}
for k, v in pairs(DEFAULTS) do
  local saved = Storage.get(NS .. k, v)
  if type(saved) == type(v) then cfg[k] = saved else cfg[k] = v end
end

local function save(k, v)
  cfg[k] = v
  Storage.set(NS .. k, v)
end

-- ---------- stan ----------
local state = {
  startMs = nil,       -- start sesji huntu
  startExp = nil,
  ringStartMs = nil,
  lastAlarm = {},      -- typ -> ms
}

local function now()
  return Client.getTimeMillis() or 0
end

local function fmtDuration(ms)
  local s = math.floor((ms or 0) / 1000)
  return string.format("%d:%02d:%02d", math.floor(s / 3600), math.floor(s / 60) % 60, s % 60)
end

local function fmtNum(n)
  n = math.floor(n or 0)
  local s = tostring(n)
  local out = s:reverse():gsub("(%d%d%d)", "%1 "):reverse()
  return (out:gsub("^ ", ""))
end

local function alarm(kind, text)
  local t = now()
  local last = state.lastAlarm[kind]
  if last and (t - last) < cfg.alarmCooldownS * 1000 then return end
  state.lastAlarm[kind] = t
  Alarm.trigger(text, { sound = true, flash = true })
end

local function isMage()
  local v = Player.getVocation()
  return v ~= nil and (v.family == "sorcerer" or v.family == "druid")
end

-- ---------- HUD ----------
local group = HUD.newGroup(20, 120, { key = "hunt", title = "Hunt", draggable = true, width = 190 })
local hudHp = HUD.new(0, 0, "HP -", { })
local hudMana = HUD.new(0, 0, "MP -", { })
local hudExp = HUD.new(0, 0, "EXP/h -", { })
local hudInfo = HUD.new(0, 0, "Czas -", { })
local hudWarn = HUD.new(0, 0, "", { })
group:add(hudHp, 0, 24)
group:add(hudMana, 0, 48)
group:add(hudExp, 0, 72)
group:add(hudInfo, 0, 96)
group:add(hudWarn, 0, 120)

local COLOR_OK, COLOR_WARN, COLOR_BAD, COLOR_INFO = "#55dd88", "#f2c14e", "#ff5c5c", "#cfd8e3"

local function colorFor(pct, warn, crit)
  if pct == nil then return COLOR_INFO end
  if pct <= crit then return COLOR_BAD end
  if pct <= warn then return COLOR_WARN end
  return COLOR_OK
end

-- ---------- glowna petla ----------
local function tick()
  if not Player.isOnline() then
    state.startMs, state.startExp, state.ringStartMs = nil, nil, nil
    return
  end

  local t = now()
  if not state.startMs then
    state.startMs = t
    state.startExp = Player.getExperience()
    state.ringStartMs = t
  end

  local hp = Player.getHealthPercent()
  local mp = Player.getManaPercent()
  local mage = isMage()

  -- HP: knight patrzy na HP, mag tez, ale mag ma wyzsze progi many
  hudHp:setText(string.format("HP %s%%  (%s)", hp and math.floor(hp) or "-", fmtNum(Player.getHealth() or 0)))
  hudHp:setColor(colorFor(hp, cfg.hpWarn, cfg.hpCrit))

  local mpCrit = mage and cfg.manaWarn or 0
  local mpWarn = mage and (cfg.manaWarn + 20) or 0
  hudMana:setText(string.format("MP %s%%  (%s)", mp and math.floor(mp) or "-", fmtNum(Player.getMana() or 0)))
  hudMana:setColor(colorFor(mp, mpWarn, mpCrit))

  -- EXP/h
  local exp = Player.getExperience()
  local elapsed = t - (state.startMs or t)
  if exp and state.startExp and elapsed > 60000 then
    local perHour = (exp - state.startExp) * 3600000 / elapsed
    hudExp:setText("EXP/h " .. fmtNum(perHour))
    hudExp:setColor(COLOR_INFO)
  else
    hudExp:setText("EXP/h (liczę...)")
    hudExp:setColor(COLOR_INFO)
  end

  -- czas + stamina + soul
  local prog = Player.getProgress()
  local extras = ""
  if prog and prog.available then
    if prog.soul then extras = extras .. "  soul " .. math.floor(prog.soul) end
    if prog.stamina and prog.stamina.minutes then
      extras = extras .. string.format("  stam %d:%02d", math.floor(prog.stamina.minutes / 60), prog.stamina.minutes % 60)
    end
  end
  hudInfo:setText("Czas " .. fmtDuration(elapsed) .. extras)
  hudInfo:setColor(COLOR_INFO)

  -- ostrzezenia w jednej linii
  local warns = {}
  if Player.isParalyzed() then warns[#warns + 1] = "PARALIZ"; alarm("para", "PARALIZ!") end
  if hp and hp <= cfg.hpCrit then warns[#warns + 1] = "NISKIE HP"; alarm("hp", "HP " .. math.floor(hp) .. "%") end
  if mage and mp and mp <= cfg.manaWarn then warns[#warns + 1] = "NISKA MANA"; alarm("mp", "Mana " .. math.floor(mp) .. "%") end
  if mage then
    local ms = Player.getManaShield()
    if ms and ms.available and ms.active and ms.percent then
      warns[#warns + 1] = "MS " .. math.floor(ms.percent) .. "%"
    end
  end
  if cfg.ringMinutes > 0 and state.ringStartMs and (t - state.ringStartMs) >= cfg.ringMinutes * 60000 then
    warns[#warns + 1] = "ZMIEN RING"
    alarm("ring", "Zmien pierscien/amulet")
  end
  hudWarn:setText(#warns > 0 and table.concat(warns, " | ") or "ok")
  hudWarn:setColor(#warns > 0 and COLOR_BAD or COLOR_OK)

  -- awaryjny stop (opcjonalny): zatrzymuje Targeting/Spellcaster/Cavebot, healing zostaje
  if cfg.panicStop and hp and hp <= cfg.panicHp then
    if not state.panicSent or (t - state.panicSent) > 10000 then
      state.panicSent = t
      Assistant.stopHunt()
      Alarm.trigger("STOP: HP " .. math.floor(hp) .. "%", { sound = true, flash = true })
    end
  end
end

Timer.every(NS .. "tick", 500, tick)

-- ---------- okno ustawien ----------
local win = UI.createWindow("Hunt HUD - ustawienia", { width = 320, height = 420 })

win:addLabel("Progi HP / many")
win:addNumber("HP zolty od (%)", cfg.hpWarn, 1, 99, function(v) save("hpWarn", v) end)
win:addNumber("HP alarm od (%)", cfg.hpCrit, 1, 99, function(v) save("hpCrit", v) end)
win:addNumber("Mana alarm (%) - mag", cfg.manaWarn, 1, 99, function(v) save("manaWarn", v) end)

win:addLabel("Przypomnienie o ringu/amulecie")
win:addNumber("Co ile minut (0 = wylacz)", cfg.ringMinutes, 0, 600, function(v) save("ringMinutes", v) end)
win:addButton("Ring zmieniony (zeruj licznik)", function()
  state.ringStartMs = now()
  state.lastAlarm["ring"] = nil
  Client.showMessage("Licznik ringu wyzerowany")
end)

win:addLabel("Awaryjny stop (healing zostaje wlaczony)")
win:addCheckbox("Zatrzymaj hunt przy niskim HP", cfg.panicStop, function(v) save("panicStop", v) end)
win:addNumber("Stop przy HP <= (%)", cfg.panicHp, 1, 90, function(v) save("panicHp", v) end)

win:addButton("Zeruj exp/h i czas", function()
  state.startMs = now()
  state.startExp = Player.getExperience()
  Client.showMessage("Sesja zrestartowana")
end)

win:addButton("Zatrzymaj hunt teraz", function() Assistant.stopHunt() end)

-- Katalog czarow (klucze potrzebne do Spells.cast w kolejnych skryptach).
local function spellRows()
  local rows = {}
  local ok, catalog = pcall(Spells.getCatalog)
  if ok and type(catalog) == "table" then
    for key, entry in pairs(catalog) do
      local name = ""
      if type(entry) == "table" then name = tostring(entry.name or entry.words or entry.incantation or "") end
      rows[#rows + 1] = { tostring(key):sub(1, 60), name:sub(1, 60) }
    end
    table.sort(rows, function(a, b) return a[1] < b[1] end)
  end
  while #rows > 500 do table.remove(rows) end
  return rows
end

win:addLabel("Katalog czarow (klucz | nazwa)")
local spellTable = win:addTable({ "Klucz", "Nazwa" }, spellRows(), nil, { visibleRows = 8 })
win:addButton("Odswiez katalog", function() spellTable:setRows(spellRows()) end)

-- ---------- skrot klawiszowy ----------
-- Ctrl+Shift+Q = natychmiastowy stop huntu (Targeting/Spellcaster/Cavebot), healing zostaje.
local hk, reason = Hotkeys.tryBind("Ctrl+Shift+Q", function()
  Assistant.stopHunt()
  Alarm.trigger("Hunt zatrzymany", { sound = true })
end)
if not hk then
  Diagnostics.log("warn", "Hotkey Ctrl+Shift+Q niedostepny: " .. tostring(reason))
end

-- Przycisk otwierajacy ustawienia na HUD-zie.
local hudSettings = HUD.new(0, 0, "[ustawienia]", { })
group:add(hudSettings, 0, 144)
hudSettings:setColor("#8ab4f8")
hudSettings:setCallback(function() win:show() end)

Diagnostics.log("info", "Hunt HUD uruchomiony (API " .. tostring(Client.getApiVersion()) .. ")")
