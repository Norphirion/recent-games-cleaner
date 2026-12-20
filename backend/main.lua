-- Recent Games Cleaner, Lua backend.
--
-- Its only job is to declare patches: Millennium edits Steam's JavaScript as it
-- is served. Two of them route a list of games through the plugin's frontend,
-- which removes the hidden ones and fills in with older games: the library's
-- Recent Games shelf, and Big Picture's home carousel. The third adds an entry
-- to the menu of a game, the only way to hide one with a controller.

local logger     = require("logger")
local millennium = require("millennium")

local function on_load()
    logger:info("Recent Games Cleaner loaded, Millennium " .. millennium.version())
    millennium.ready()
end

local function on_unload()
    logger:info("Recent Games Cleaner unloaded")
end

-- The shelf component reads `<store>.GetCollection(<ids>.Recent).visibleApps`.
-- Steam reads that collection in four other places too, so the net is cast on
-- what only the shelf has right after it: the empty check and its layout.
-- Names are matched with or without a module prefix (`a.b.c` or `b.c`): Steam
-- switched from one to the other in December 2026.
local SHELF_LIST = [[(?:[\w$]+\.)+GetCollection\((?:[\w$]+\.)+Recent\)\.visibleApps]]
-- React's name is read a little before the list, in the same component.
local SHELF_REACT = [[([\w$]+)(\.useImperativeHandle\([^;]{1,120};let [^;]{1,160}?,[\w$]+=)]]
local SHELF_NEXT = [[,[\w$]+=[\w$]+\.length===0,[\w$]+=[\w$]+\.bShortLayout]]

local BIG_PICTURE_LIST = [[=([\w$]+\(\)),([\w$]+=([\w$]+)\.useMemo\(\(\)=>JSON\.parse\([\w$]+\),\[[\w$]+\]\),[\w$]+=(\(0,[\w$]+\.[\w$]+\)|[\w$]+)\(\(\)=>(?:[\w$]+\.)+MainRunningApp)]]
local GAME_MENU = [[(\(0,[\w$]+\.jsx\)\([\w$]+,\{rgApps:([\w$]+)\}\),)([\w$]+\.length==1&&!(?:[\w$]+\.)+BKioskModeLocked\(\))]]

-- Steam used to ship its interface as one sp.js; since December 2026 it is
-- split into chunk~<hash>.js files whose names change with each update.
local STEAM_UI = [[(?:sp|chunk~[0-9a-f]+)\.js]]

-- Booting straight into Big Picture draws its home before Millennium has created
-- its list of plugins, and before this plugin is in it. So the patched code never
-- assumes either, and calls the same React hooks with or without the plugin:
-- React takes the page down when a component changes its hooks on the way. The
-- frontend bumps the version and sends the event when its list changes, its
-- first load included, which draws the page again.
local PLUGIN = [[window.PLUGIN_LIST?.["recent-games-cleaner"]?]]
local FOLLOW = [[.useSyncExternalStore(rgcDraw=>(window.addEventListener("recent-games-cleaner",rgcDraw),()=>window.removeEventListener("recent-games-cleaner",rgcDraw)),()=>window.recentGamesCleanerVersion??0)]]

local function get_patches()
    return {
        {
            find = SHELF_REACT .. SHELF_LIST .. SHELF_NEXT,
            file = STEAM_UI,
            transforms = {
                {
                    match = SHELF_REACT .. "(" .. SHELF_LIST .. ")(" .. SHELF_NEXT .. ")",
                    replace = [[\1\2(rgcList=>(\1]] .. FOLLOW .. "," .. PLUGIN .. [[.shelfGames?.(rgcList)??rgcList))(\3)\4]],
                },
            },
        },
        -- Big Picture's home builds its own list (played on this PC, bought
        -- lately, installed) and hands it over as JSON: the only place in Steam
        -- that parses a hook's result this way. The hook right after it, which
        -- follows Steam's data, wraps the call.
        {
            find = BIG_PICTURE_LIST,
            file = STEAM_UI,
            transforms = {
                {
                    match = BIG_PICTURE_LIST,
                    replace = [[=(rgcList=>(\3]] .. FOLLOW .. [[,\4(()=>]] .. PLUGIN .. [[.bigPictureGames?.(rgcList)??rgcList)))(\1),\2]],
                },
            },
        },
        -- The menu of a game, shared by the desktop library and Big Picture:
        -- the entry goes right before the separator above Properties.
        {
            find = GAME_MENU,
            file = STEAM_UI,
            transforms = {
                {
                    match = GAME_MENU,
                    -- The parenthesis keeps \1 apart from what follows: glued to a
                    -- name, Millennium reads another group, and reverts the file.
                    replace = [[\1(]] .. PLUGIN .. [[.gameMenuItem?.(\2)??null),\3]],
                },
            },
        },
    }
end

return {
    on_load = on_load,
    on_unload = on_unload,
    patches = get_patches(),
}
