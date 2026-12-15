import type { Topic } from "./src/shared.ts";
export const packs: Record<Topic, string[]> = {
  Food: "pizza|samosa|burger|dosa|sushi|noodles|taco|ice cream|donut|chocolate|pancakes|hot dog|popcorn|sandwich|biryani|croissant|waffle|cake|fries|fried egg|pasta|cookie|toast|pretzel|idli|salad|cheese|burrito|cupcake|dumplings|omelette|pudding".split(
    "|",
  ),
  Fruits:
    "apple orange mango strawberry banana pineapple kiwi grapes papaya cherry pear coconut watermelon lemon peach avocado lychee plum guava raspberry pomegranate blueberry dragonfruit fig lime jackfruit durian apricot blackberry passionfruit".split(
      " ",
    ),
  Vehicles:
    "car|scooter|auto rickshaw|bus|train|helicopter|taxi|bicycle|skateboard|tractor|airplane|ambulance|motorcycle|sailboat|submarine|rocket|metro|fire truck|crane|bulldozer|hot air balloon|tram|jeep|canoe|yacht|hovercraft|truck|race car|snowmobile|unicycle".split(
      "|",
    ),
  "Famous people":
    "Stephen Hawking|Albert Einstein|Charlie Chaplin|Michael Jackson|Mahatma Gandhi|Isaac Newton|Usain Bolt|Cristiano Ronaldo|Lionel Messi|Virat Kohli|MS Dhoni|Sachin Tendulkar|Elvis Presley|Freddie Mercury|Steve Jobs|Elon Musk|Neil Armstrong|Thomas Edison|Leonardo da Vinci|Vincent van Gogh|Frida Kahlo|Queen Elizabeth|Cleopatra|Nikola Tesla|Serena Williams"
      .split("|")
      .map((x) => x.toLowerCase()),
  Objects:
    "hat umbrella key mirror guitar book backpack clock scissors hammer watch toothbrush candle camera chair bottle spoon ladder pillow shoe mug pencil clockwork telescope skateboard helmet headphones bell lamp glasses wallet".split(
      " ",
    ),
  Tech: "phone|laptop|keyboard|microphone|computer mouse|printer|camera|smartwatch|robot|drone|satellite|monitor|wifi|charger|battery|floppy disk|game controller|router|memory card|projector|usb cable|headphones|speaker|tablet|hard drive|calculator|joystick|touchscreen|webcam|earbuds".split(
    "|",
  ),
  Companies:
    "apple|google|microsoft|nike|adidas|amazon|tesla|starbucks|mcdonalds|pepsi|coca cola|youtube|netflix|instagram|facebook|spotify|snapchat|puma|shell|audi|mercedes|bmw|toyota|ferrari|whatsapp|target|dominos|mastercard|airbnb|reddit|tiktok|uber".split(
      "|",
    ),
  Animals:
    "cat dog snake crocodile elephant giraffe turtle whale penguin duck panda koala kangaroo bat zebra tiger lion dolphin rabbit owl shark fox crab snail frog monkey horse spider parrot bee".split(
      " ",
    ),
  Sports:
    "football|badminton|cricket|basketball|swimming|skiing|snowboarding|cycling|running|surfing|volleyball|tennis|golf|hockey|baseball|chess|rugby|table tennis|bowling|archery|skating|gymnastics|diving|sailing|wrestling|climbing|boxing|polo|skateboarding|rowing".split(
      "|",
    ),
};
