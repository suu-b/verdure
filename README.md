<img src="public/logo.png" alt="Verdure" height="100" />

# Verdure
Verdure (See [Naming](#naming)) is a personal lexicon of words that I have encountered while reading. There were a few features that I wanted in a lexicon:
- A minimal interface that really has very else obstacles between and the word I am trying to learn. Ideally, I'd like to be able to look up words I encounter with very few keystrokes.
- Quizzing functionality to aid in memorization.

However, I think that the fact that this lexicon would contain the words I have encountered limits the word pool. I do admit that in case I encounter a totally new word (which I may not realize) - I wouldn't find its meaning in here. Which in this workflow is - a nuisance because I would end up on different more reliable lexicon (maybe cambridge or oxford?). On the upside, it may really help me to memorize already encountered words reliably. Each time I look up a word in there and find its meaning, it would seem to scold me - 'your dumb cerebrum already knows this word'.

For these reasons, I really think it is worth it though I may have terribly failed to sell it.

## Naming
Verdure (_vûr′jər_) refers to the green-ness of foliage. There are two reasons I chose this name for my personal lexicon:
- This happened to be one of the words I was learning when I first conceptualized this project.
- I feel it beautifully captures the essence of language - the green-ness of beautifully crafted sentences.

## Setup

Verdure includes a curated, growing default lexicon loaded from [`suu-b/shbhmt_archive`](https://github.com/suu-b/shbhmt_archive/blob/main/verdure/lexicon.json) — toggle it on or off anytime in **settings**.

To store your own words (in `verdure/lexicon.json` via the GitHub Contents API, no database or backend needed):

1. Create a GitHub repo (private recommended; can be empty).
2. Create a [fine-grained token](https://github.com/settings/personal-access-tokens/new) scoped only to that repo with **Contents: Read and write**.
3. Open the **settings (gear)** icon in Verdure, enter `owner/repo` and the token (defaults: `verdure/lexicon.json`, `main`), and click **Save**.

Credentials stay in your browser's `localStorage` — repeat step 3 on each device. Your own words stay separate from the default lexicon (and override duplicates), and your first saved word creates the branch and file automatically.

```bash
git clone https://github.com/suu-b/verdure.git
cd verdure
npm install
npm run dev
```
