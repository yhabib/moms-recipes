import Types "../types";

/// Hard-coded placeholder recipes served until real storage exists.
module {
  public let all : [Types.Recipe] = [
    {
      id = "lentil-soup";
      title = "Mom's Lentil Soup";
      servings = 4;
      tags = ["soup", "vegetarian"];
      author = null;
      prepMinutes = ?10;
      cookMinutes = ?40;
      difficulty = ?#easy;
      markdown = "# Mom's Lentil Soup

A cozy, one-pot soup for cold evenings.

## Ingredients

- 1 cup brown lentils, rinsed
- 1 onion, diced
- 2 carrots, diced
- 2 cloves garlic, minced
- 1 tsp ground cumin
- 6 cups vegetable stock
- Juice of 1/2 lemon
- Salt and pepper

## Steps

1. Soften the onion and carrots in olive oil for 5 minutes.
2. Add the garlic and cumin and cook for 1 minute.
3. Add the lentils and stock, bring to a boil, then simmer for 30 minutes.
4. Season with salt, pepper and lemon juice.

> Tip: blend half of the soup for a creamier texture.
";
    },
    {
      id = "apple-cake";
      title = "Sunday Apple Cake";
      servings = 8;
      tags = ["dessert", "baking"];
      author = null;
      prepMinutes = ?20;
      cookMinutes = ?45;
      difficulty = ?#medium;
      markdown = "# Sunday Apple Cake

## Ingredients

- 3 apples, peeled and sliced
- 200 g flour
- 150 g sugar
- 3 eggs
- 100 ml olive oil
- 1 tsp baking powder
- 1 tsp cinnamon

## Steps

1. Preheat the oven to 180 °C.
2. Whisk the eggs and sugar until pale, then add the oil.
3. Fold in the flour, baking powder and cinnamon.
4. Pour into a greased tin, top with the apple slices.
5. Bake for 40 minutes, until a skewer comes out clean.
";
    },
    {
      id = "tomato-rice";
      title = "Tomato Rice";
      servings = 4;
      tags = ["side dish", "vegetarian"];
      author = null;
      prepMinutes = ?10;
      cookMinutes = ?35;
      difficulty = ?#easy;
      markdown = "# Tomato Rice

## Ingredients

- 2 cups rice
- 3 ripe tomatoes, grated
- 1 onion, finely chopped
- 4 cups water or stock
- Salt

## Steps

1. Fry the onion until golden.
2. Add the grated tomato and cook for 10 minutes.
3. Stir in the rice, add the water and salt.
4. Cover and simmer for 18 minutes, then rest for 5.
";
    },
    {
      id = "rustic-no-knead-bread";
      title = "Rustic No-Knead Bread";
      servings = 8;
      tags = ["bread", "baking", "vegan"];
      author = null;
      prepMinutes = ?740;
      cookMinutes = ?45;
      difficulty = ?#medium;
      markdown = "# Rustic No-Knead Bread

A crusty, chewy loaf that needs almost no effort, just time. The dough rests overnight and bakes in a hot pot.

## Ingredients

- 400 g bread flour
- 1 tsp salt
- 1/2 tsp instant yeast
- 300 ml cool water

## Steps

1. Mix the flour, salt and yeast in a large bowl, then stir in the water until no dry flour remains.
2. Cover and let the dough rest at room temperature for 12 hours, until bubbly and doubled.
3. Fold the dough over itself a few times on a floured surface, shape into a ball and rest for 1 hour.
4. Heat a lidded heavy pot in the oven at 230°C for 30 minutes.
5. Place the dough in the hot pot, cover and bake for 30 minutes, then uncover and bake for 15 minutes more until deep golden.

> Tip: let the loaf cool for at least 30 minutes before slicing so the crumb sets.
";
    },
    {
      id = "soft-dinner-rolls";
      title = "Soft Dinner Rolls";
      servings = 12;
      tags = ["bread", "baking"];
      author = null;
      prepMinutes = ?120;
      cookMinutes = ?18;
      difficulty = ?#medium;
      markdown = "# Soft Dinner Rolls

Pillowy, lightly sweet rolls that are perfect for a family dinner. Brushed with butter, they stay soft for days.

## Ingredients

- 500 g flour
- 7 g instant yeast
- 50 g sugar
- 1 tsp salt
- 250 ml warm milk
- 1 egg
- 60 g butter, softened

## Steps

1. Mix the flour, yeast, sugar and salt, then add the milk, egg and butter.
2. Knead for 8 minutes until smooth and elastic.
3. Cover and let rise for 1 hour until doubled.
4. Divide into 12 pieces, shape into balls and place them close together in a greased tray.
5. Let rise for 30 minutes, then bake at 190°C for 18 minutes until golden.
6. Brush the hot rolls with a little melted butter.

> Tip: warm milk should feel comfortably warm, not hot, so it does not kill the yeast.
";
    },
    {
      id = "skillet-cornbread";
      title = "Skillet Cornbread";
      servings = 8;
      tags = ["bread", "baking", "side dish"];
      author = null;
      prepMinutes = ?15;
      cookMinutes = ?25;
      difficulty = ?#easy;
      markdown = "# Skillet Cornbread

A golden cornbread with a crisp crust, baked in a cast-iron skillet. Great with soup or chili.

## Ingredients

- 150 g cornmeal
- 100 g flour
- 1 tbsp sugar
- 2 tsp baking powder
- 1/2 tsp salt
- 250 ml buttermilk
- 2 eggs
- 60 g butter, melted

## Steps

1. Heat a 25 cm skillet in the oven at 220°C for 5 minutes.
2. Whisk the cornmeal, flour, sugar, baking powder and salt together.
3. Whisk in the buttermilk, eggs and most of the melted butter until just combined.
4. Brush the hot skillet with the remaining butter and pour in the batter.
5. Bake for 20 minutes until golden and a toothpick comes out clean.

> Tip: do not overmix the batter, or the cornbread will turn out tough.
";
    },
    {
      id = "roasted-tomato-soup";
      title = "Roasted Tomato Soup";
      servings = 4;
      tags = ["soup", "vegetarian"];
      author = null;
      prepMinutes = ?15;
      cookMinutes = ?45;
      difficulty = ?#easy;
      markdown = "# Roasted Tomato Soup

Roasting the tomatoes brings out their sweetness and gives the soup a deep, rich flavor.

## Ingredients

- 1 kg ripe tomatoes, halved
- 1 onion, quartered
- 4 cloves garlic
- 3 tbsp olive oil
- 500 ml vegetable stock
- 1 tsp sugar
- 1/2 tsp salt

## Steps

1. Spread the tomatoes, onion and garlic on a tray, drizzle with the oil and sprinkle with salt.
2. Roast at 200°C for 35 minutes until soft and lightly charred.
3. Transfer everything to a pot, add the stock and sugar and simmer for 10 minutes.
4. Blend until smooth and season to taste.

> Tip: serve with a grilled cheese sandwich or a spoonful of yogurt on top.
";
    },
    {
      id = "potato-leek-soup";
      title = "Potato and Leek Soup";
      servings = 4;
      tags = ["soup", "vegetarian"];
      author = null;
      prepMinutes = ?15;
      cookMinutes = ?30;
      difficulty = ?#easy;
      markdown = "# Potato and Leek Soup

A smooth, comforting soup made from just a few humble ingredients.

## Ingredients

- 3 leeks, white and light green parts, sliced
- 500 g potatoes, peeled and cubed
- 2 tbsp butter
- 1 litre vegetable stock
- 100 ml milk
- 1/2 tsp salt

## Steps

1. Melt the butter in a pot and gently cook the leeks for 8 minutes until soft.
2. Add the potatoes and stock, bring to a boil and simmer for 20 minutes.
3. Blend until smooth, stir in the milk and warm through.
4. Season with salt and pepper.

> Tip: wash the sliced leeks well in a bowl of water, since grit hides between the layers.
";
    },
    {
      id = "chicken-noodle-soup";
      title = "Homemade Chicken Noodle Soup";
      servings = 6;
      tags = ["soup", "chicken", "main"];
      author = null;
      prepMinutes = ?20;
      cookMinutes = ?50;
      difficulty = ?#easy;
      markdown = "# Homemade Chicken Noodle Soup

A warming soup with tender chicken, vegetables and noodles, just like the one you want when you are under the weather.

## Ingredients

- 500 g chicken thighs
- 1 onion, diced
- 2 carrots, sliced
- 2 celery stalks, sliced
- 2 cloves garlic, minced
- 1.5 litres chicken stock
- 150 g egg noodles
- 1 tbsp olive oil
- 1/2 tsp salt

## Steps

1. Soften the onion, carrots and celery in the oil for 5 minutes, then add the garlic for 1 minute.
2. Add the chicken and stock, bring to a boil and simmer for 25 minutes.
3. Lift out the chicken, shred it and return it to the pot.
4. Add the noodles and cook for 8 minutes until tender.
5. Season with salt and pepper.

> Tip: cook the noodles in the soup only if you will eat it right away, as they soak up broth when stored.
";
    },
    {
      id = "garlic-roast-potatoes";
      title = "Garlic Roast Potatoes";
      servings = 6;
      tags = ["side dish", "vegan"];
      author = null;
      prepMinutes = ?15;
      cookMinutes = ?50;
      difficulty = ?#easy;
      markdown = "# Garlic Roast Potatoes

Crispy-edged roast potatoes tossed with garlic and herbs.

## Ingredients

- 1 kg potatoes, cut into chunks
- 4 tbsp olive oil
- 6 cloves garlic, unpeeled
- 2 sprigs rosemary
- 1 tsp salt

## Steps

1. Boil the potatoes in salted water for 8 minutes, then drain and shake them to roughen the edges.
2. Heat the oil in a roasting tray in a 220°C oven for 5 minutes.
3. Toss the potatoes in the hot oil, add the garlic and rosemary.
4. Roast for 40 minutes, turning once, until deep golden and crisp.

> Tip: the rough edges from shaking the parboiled potatoes are what turn extra crisp.
";
    },
    {
      id = "honey-glazed-carrots";
      title = "Honey-Glazed Carrots";
      servings = 4;
      tags = ["side dish", "vegetarian", "quick"];
      author = null;
      prepMinutes = ?10;
      cookMinutes = ?15;
      difficulty = ?#easy;
      markdown = "# Honey-Glazed Carrots

Tender carrots in a sticky, buttery honey glaze.

## Ingredients

- 500 g carrots, sliced
- 2 tbsp butter
- 2 tbsp honey
- 100 ml water
- 1/2 tsp salt
- 1 tsp lemon juice

## Steps

1. Put the carrots, butter, honey, water and salt in a wide pan.
2. Cover and simmer for 8 minutes until the carrots are nearly tender.
3. Uncover and cook for 5 minutes until the liquid becomes a glaze.
4. Stir in the lemon juice and serve.

> Tip: cut the carrots into even pieces so they cook at the same speed.
";
    },
    {
      id = "bread-and-butter-pudding";
      title = "Bread and Butter Pudding";
      servings = 6;
      tags = ["dessert", "baking"];
      author = null;
      prepMinutes = ?20;
      cookMinutes = ?40;
      difficulty = ?#easy;
      markdown = "# Bread and Butter Pudding

A classic custardy pudding that turns leftover bread into something special.

## Ingredients

- 8 slices white bread, buttered
- 50 g raisins
- 3 eggs
- 400 ml milk
- 100 ml cream
- 60 g sugar
- 1 tsp vanilla extract
- 1/2 tsp cinnamon

## Steps

1. Cut the bread into triangles and layer them in a buttered baking dish with the raisins.
2. Whisk the eggs, milk, cream, sugar and vanilla together.
3. Pour over the bread and let it soak for 15 minutes.
4. Sprinkle with cinnamon and bake at 170°C for 40 minutes until set and golden.

> Tip: use slightly stale bread, since it soaks up the custard without turning mushy.
";
    },
    {
      id = "lemon-yogurt-loaf";
      title = "Lemon Yogurt Loaf Cake";
      servings = 10;
      tags = ["dessert", "baking"];
      author = null;
      prepMinutes = ?15;
      cookMinutes = ?50;
      difficulty = ?#easy;
      markdown = "# Lemon Yogurt Loaf Cake

A moist, bright loaf cake with a simple lemon glaze.

## Ingredients

- 200 g flour
- 150 g sugar
- 2 tsp baking powder
- 1/4 tsp salt
- 150 g plain yogurt
- 3 eggs
- 80 ml vegetable oil
- 2 lemons, zest and juice
- 100 g icing sugar

## Steps

1. Whisk the flour, sugar, baking powder and salt in a bowl.
2. Whisk the yogurt, eggs, oil, lemon zest and 3 tbsp lemon juice, then fold into the dry ingredients.
3. Pour into a lined 22 cm loaf tin and bake at 180°C for 50 minutes.
4. Mix the icing sugar with 2 tbsp lemon juice and drizzle over the cooled loaf.

> Tip: rub the zest into the sugar first to release more lemon flavor.
";
    },
  ];
};
