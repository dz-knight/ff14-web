import { readAsset } from "./data-cache.js";
import { state } from "./state.js";
import { formatNpcCoordinate } from "./utils.js";

const pending = new Map();

function indexCatalog(data) {
  if (data.version !== 1 || !Array.isArray(data.recipes) || !data.shops || !data.vendors || !data.names || !data.prices) {
    throw new Error("物品关联资料格式无效");
  }
  const craft = new Map(), usage = new Map();
  function add(index, id, row) {
    if (!index.has(id)) index.set(id, []);
    index.get(id).push(row);
  }
  for (const row of data.recipes) {
    add(craft, row[1], row);
    for (let i = 0; i < row[5].length; i += 2) add(usage, row[5][i], row);
  }
  return { ...data, craft, usage };
}

function expandRecipe([ID, result, AmountResult, job, level, materials], names) {
  function item(id) {
    const meta = state.itemMappingById?.get(id);
    return { ID: id, Name: meta?.name || names[id] || `物品 #${id}`, Icon: meta?.icon || "" };
  }
  const recipe = {
    ID, AmountResult, ItemResultTargetID: result, ItemResult: item(result),
    CraftType: { Name: job }, RecipeLevelTable: { ClassJobLevel: level },
  };
  for (let i = 0; i < materials.length; i += 2) {
    const id = materials[i];
    recipe[`ItemIngredient${i / 2}TargetID`] = id;
    recipe[`ItemIngredient${i / 2}`] = item(id);
    recipe[`AmountIngredient${i / 2}`] = materials[i + 1];
  }
  return recipe;
}

export async function getCatalogDetails(id, limits) {
  const key = "detail-" + (id % 64);
  if (!pending.has(key)) {
    const request = readAsset(key, data => data?.version === 1 && data.details && data.names &&
      data.shops && data.prices && data.vendors && Array.isArray(data.recipes))
      .then(indexCatalog).catch(error => { pending.delete(key); throw error; });
    pending.set(key, request);
  }
  const data = await pending.get(key);
  const craft = data.craft.get(id) || [];
  const usage = data.usage.get(id) || [];
  const shopIds = data.shops[id] || [];
  const price = data.prices[id] || null;
  const vendors = shopIds.flatMap(shopId => (data.vendors[shopId] || []).map(npc => ({
    ...npc, shopId, price, coordinate: formatNpcCoordinate(npc.x, npc.y),
  })));
  return {
    detail: data.details[id], aliases: data.aliases,
    craft: craft.slice(0, limits.craftRecipes).map(row => expandRecipe(row, data.names)),
    usage: usage.slice(0, limits.usageRecipes).map(row => expandRecipe(row, data.names)),
    craftCount: craft.length, usageCount: usage.length, shopIds, price,
    vendors: vendors.slice(0, limits.shopSources),
  };
}
