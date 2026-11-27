/* Olive & Oat Market - demo catalogue. Every name, price, person and address here is made up. */
(function () {
  'use strict';
  var OO = (window.OO = window.OO || {});

  OO.categories = [
    { id: 'fruits', name: 'Fruits', icon: 'apple' },
    { id: 'vegetables', name: 'Vegetables', icon: 'broccoli' },
    { id: 'bakery', name: 'Bakery', icon: 'bread' },
    { id: 'dairy', name: 'Dairy & Eggs', icon: 'cheese' },
    { id: 'meat', name: 'Meat & Fish', icon: 'fish' },
    { id: 'drinks', name: 'Drinks', icon: 'juice' },
    { id: 'snacks', name: 'Snacks', icon: 'cookie' },
    { id: 'pantry', name: 'Pantry', icon: 'honey' }
  ];

  OO.products = [
    { id: 'apples', name: 'Honeycrisp Apples', cat: 'fruits', icon: 'apple', price: 3.49, old: 4.29, unit: '1 kg', rating: 4.8, badge: 'sale', desc: 'Crisp, juicy and sweet-tart, picked this week at Hillside Orchard.' },
    { id: 'oranges', name: 'Navel Oranges', cat: 'fruits', icon: 'orange', price: 2.99, old: 3.79, unit: '1 kg', rating: 4.6, badge: 'sale', desc: 'Seedless and easy to peel. Perfect for lunchboxes and fresh juice.' },
    { id: 'bananas', name: 'Fairtrade Bananas', cat: 'fruits', icon: 'banana', price: 1.29, unit: 'bunch of 5', rating: 4.7, desc: 'Green tips today, perfectly yellow by the weekend.' },
    { id: 'strawberries', name: 'Sweet Strawberries', cat: 'fruits', icon: 'strawberry', price: 4.5, old: 5.5, unit: '400 g', rating: 4.9, badge: 'sale', desc: 'Sun-ripened and hand-picked. Best enjoyed within two days.' },
    { id: 'grapes', name: 'Red Seedless Grapes', cat: 'fruits', icon: 'grapes', price: 3.99, old: 4.79, unit: '500 g', rating: 4.5, badge: 'sale', desc: 'Plump, crunchy and naturally sweet. Washed and ready to snack.' },
    { id: 'lemons', name: 'Unwaxed Lemons', cat: 'fruits', icon: 'lemon', price: 1.89, unit: 'pack of 4', rating: 4.6, badge: 'organic', desc: 'Zesty organic lemons with unwaxed skin, great for baking.' },
    { id: 'avocado', name: 'Ripe & Ready Avocado', cat: 'vegetables', icon: 'avocado', price: 1.79, unit: 'each', rating: 4.7, badge: 'new', desc: 'Creamy Hass avocados, ripened in store so they are ready tonight.' },
    { id: 'tomatoes', name: 'Vine Tomatoes', cat: 'vegetables', icon: 'tomato', price: 2.49, old: 2.99, unit: '500 g', rating: 4.6, badge: 'sale', desc: 'Grown in local glasshouses and left on the vine for flavour.' },
    { id: 'carrots', name: 'Bunched Carrots', cat: 'vegetables', icon: 'carrot', price: 1.19, unit: '1 kg', rating: 4.5, badge: 'organic', desc: 'Sweet organic carrots with their tops on. Roast, grate or munch.' },
    { id: 'broccoli', name: 'Tenderstem Broccoli', cat: 'vegetables', icon: 'broccoli', price: 1.99, unit: '200 g', rating: 4.4, desc: 'Long, tender stems that cook in four minutes flat.' },
    { id: 'peppers', name: 'Sweet Peppers', cat: 'vegetables', icon: 'pepper', price: 2.29, unit: 'pack of 3', rating: 4.5, desc: 'A red, a yellow and an orange. Crunchy and colourful.' },
    { id: 'sourdough', name: 'Country Sourdough', cat: 'bakery', icon: 'bread', price: 4.25, unit: '800 g loaf', rating: 4.9, badge: 'new', tags: 'bread loaf', desc: 'Slow-fermented for 36 hours and baked in our stores every morning.' },
    { id: 'croissants', name: 'Butter Croissants', cat: 'bakery', icon: 'croissant', price: 3.6, old: 4.2, unit: 'pack of 4', rating: 4.8, badge: 'sale', tags: 'bread pastry breakfast', desc: 'Flaky, golden and made with real cultured butter.' },
    { id: 'milk', name: 'Whole Milk', cat: 'dairy', icon: 'milk', price: 1.49, unit: '1 L', rating: 4.7, desc: 'Fresh from a single family farm, 40 miles away.' },
    { id: 'cheddar', name: 'Aged Cheddar', cat: 'dairy', icon: 'cheese', price: 5.99, unit: '250 g', rating: 4.8, desc: 'Matured for 18 months for a rich, nutty bite.' },
    { id: 'eggs', name: 'Free-Range Eggs', cat: 'dairy', icon: 'egg', price: 3.29, unit: 'dozen', rating: 4.7, badge: 'organic', desc: 'Large eggs from hens that roam freely on open pasture.' },
    { id: 'salmon', name: 'Salmon Fillets', cat: 'meat', icon: 'fish', price: 8.99, old: 9.99, unit: '2 x 120 g', rating: 4.6, badge: 'sale', tags: 'seafood', desc: 'Responsibly farmed, skin-on fillets. Pan-fry in eight minutes.' },
    { id: 'drumsticks', name: 'Chicken Drumsticks', cat: 'meat', icon: 'drumstick', price: 5.49, unit: '1 kg', rating: 4.5, tags: 'poultry meat', desc: 'Free-range chicken, perfect for the oven or the barbecue.' },
    { id: 'juice', name: 'Fresh Orange Juice', cat: 'drinks', icon: 'juice', price: 3.19, unit: '1 L', rating: 4.7, desc: 'Squeezed daily with nothing added, not even water.' },
    { id: 'coldbrew', name: 'Cold Brew Coffee', cat: 'drinks', icon: 'coffee', price: 2.79, unit: '330 ml', rating: 4.4, badge: 'new', desc: 'Steeped for 18 hours for a smooth, low-acid kick.' },
    { id: 'water', name: 'Sparkling Spring Water', cat: 'drinks', icon: 'water', price: 0.99, unit: '750 ml', rating: 4.3, desc: 'Lightly sparkling water from a mountain spring.' },
    { id: 'cookies', name: 'Choc Chip Cookies', cat: 'snacks', icon: 'cookie', price: 2.99, old: 3.49, unit: 'pack of 8', rating: 4.8, badge: 'sale', tags: 'biscuits sweets', desc: 'Chewy in the middle, crisp on the edges. Baked in store.' },
    { id: 'popcorn', name: 'Sea Salt Popcorn', cat: 'snacks', icon: 'popcorn', price: 1.99, unit: '100 g', rating: 4.4, desc: 'Air-popped and lightly salted. Film night, sorted.' },
    { id: 'oliveoil', name: 'Extra Virgin Olive Oil', cat: 'pantry', icon: 'oil', price: 7.49, unit: '500 ml', rating: 4.9, desc: 'Cold-pressed from a single estate. Peppery and bright.' },
    { id: 'honey', name: 'Wildflower Honey', cat: 'pantry', icon: 'honey', price: 5.25, unit: '340 g', rating: 4.8, badge: 'organic', desc: 'Raw honey from hives on the edge of town.' },
    { id: 'pasta', name: 'Bronze-Cut Spaghetti', cat: 'pantry', icon: 'pasta', price: 1.69, unit: '500 g', rating: 4.6, tags: 'noodles', desc: 'Rough-textured pasta that holds on to every drop of sauce.' }
  ];

  OO.testimonials = [
    { name: 'Maya R.', place: 'Riverside', text: 'The strawberries actually taste like strawberries. Delivery took 22 minutes. I timed it.' },
    { name: 'Daniel K.', place: 'Old Town', text: 'I do the weekly shop on the bus home and it is at my door before I am.' },
    { name: 'Leila H.', place: 'Harbour Point', text: 'The fresh box changed how we cook. The kids fight over the carrots now.' },
    { name: 'Sam O.', place: 'Northgate', text: 'Better prices than my old supermarket, and the driver always says hi to my dog.' },
    { name: 'Priya N.', place: 'Riverside', text: 'The bread is still warm when it arrives. That is it, that is the review.' },
    { name: 'Tom W.', place: 'Old Town', text: 'I swapped an item at 9 pm and it was sorted instantly. No phone calls, no fuss.' }
  ];

  OO.stores = [
    { name: 'Riverside', addr: '12 Mill Lane', phone: '(555) 014-2290', open: 7, close: 23, x: 26, y: 62 },
    { name: 'Old Town', addr: '4 Market Square', phone: '(555) 014-3374', open: 7, close: 22, x: 55, y: 30 },
    { name: 'Harbour Point', addr: '88 Quay Street', phone: '(555) 014-8812', open: 8, close: 23, x: 79, y: 70 }
  ];
})();
