-- Recent Games Cleaner, Lua backend.
--
-- Its only job is to declare a patch: Millennium edits Steam's JavaScript as it
-- is served, and the patch routes the Recent Games shelf's list of games
-- through the plugin's frontend, which removes the hidden ones and fills in
-- with older games. Nothing else in the library is touched.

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
    }
end

return {
    on_load = on_load,
    on_unload = on_unload,
    patches = get_patches(),
}
