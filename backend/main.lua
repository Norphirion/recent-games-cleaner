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
local SHELF_LIST = [[[\w$]+\.[\w$]+\.GetCollection\([\w$]+\.[\w$]+\.Recent\)\.visibleApps]]

local BIG_PICTURE_LIST = [[=([\w$]+\(\)),([\w$]+=[\w$]+\.useMemo\(\(\)=>JSON\.parse\([\w$]+\),\[[\w$]+\]\),[\w$]+=(\(0,[\w$]+\.[\w$]+\))\(\(\)=>[\w$]+\.[\w$]+\.MainRunningApp)]]
local GAME_MENU = [[(\(0,[\w$]+\.jsx\)\([\w$]+,\{rgApps:([\w$]+)\}\),)([\w$]+\.length==1&&![\w$]+\.[\w$]+\.BKioskModeLocked\(\))]]

local function get_patches()
    return {
        {
            find = "[\\w$]+=" .. SHELF_LIST .. [[,[\w$]+=[\w$]+\.length===0,[\w$]+=[\w$]+\.bShortLayout]],
            file = [[sp\.js]],
            transforms = {
                {
                    match = "(" .. SHELF_LIST .. ")",
                    replace = [[(#{{self}}?.useShelfGames?.(\1)??\1)]],
                },
            },
        },
        -- Big Picture's home builds its own list (played on this PC, bought
        -- lately, installed) and hands it over as JSON: the only place in Steam
        -- that parses a hook's result this way. The hook right after it, which
        -- follows Steam's data, is handed over too.
        {
            find = BIG_PICTURE_LIST,
            file = [[sp\.js]],
            transforms = {
                {
                    match = BIG_PICTURE_LIST,
                    replace = [[=(rgcList=>#{{self}}?.useBigPictureGames?.(rgcList,\3)??rgcList)(\1),\2]],
                },
            },
        },
        -- The menu of a game, shared by the desktop library and Big Picture:
        -- the entry goes right before the separator above Properties.
        {
            find = GAME_MENU,
            file = [[sp\.js]],
            transforms = {
                {
                    match = GAME_MENU,
                    -- The parenthesis keeps \1 apart from what follows: glued to a
                    -- name, Millennium reads another group, and reverts the file.
                    replace = [[\1(#{{self}}?.gameMenuItem?.(\2)??null),\3]],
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
