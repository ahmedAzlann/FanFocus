# FanFocus: Moment Radar

## 1. The fan problem we are solving

Half of India watches sports, mostly cricket on OTT and streaming apps. I first looked at buffering and lag, but big platforms already fight these with cloud, CDNs, load balancers and edge caching, so there is little room to improve there. So I moved to the experience side.

During a live match, fans get calls and notifications at the worst time. When two events overlap, like an IPL match and a football World Cup match, they can't tell which one needs their eyes.

My main finding: fans don't lose focus because they don't care. They lose it because they can't tell which moment is about to matter. A missed wicket or goal frustrates the fan and costs the platform watch time and ad value.

## 2. How our solution helps

Moment Radar gives every live match a Tension Score from 0 to 100. It uses win chance, balls or minutes left, wickets in hand, score gap, and big events like a wicket, penalty or red card. The meter shows at a glance if the game is calm, building or edge-of-seat.

With two matches, one is the main screen and the other is a small ticker with its own meter. If the second match reaches 75 or more and is clearly hotter, the phone buzzes and a 5 second countdown starts. The fan can switch and never miss the decisive moment.

The Interruption Shield pauses the stream during a call, then gives a quick recap and a 1.25x catch-up. Focus Mode holds notifications until the game is calm.

For the business, fans stay longer in the app. Ads can run in calm windows while tense moments stay ad-free, which makes premium sponsor slots more valuable.

## 3. AI tools used

Claude by Anthropic: to brainstorm and sharpen the problem, write this note, and build the working demo.
