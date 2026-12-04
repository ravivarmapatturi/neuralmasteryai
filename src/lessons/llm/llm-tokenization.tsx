import LessonShell, { type LessonStep } from '../LessonShell';
import { BpeMovie, EncodeMovie, FrequencyMovie, IdMovie, MergeMovie, RecapMovie, VocabularyMovie, WorldMovie } from '../three/llm/TokenizationScenes';

const STEPS: LessonStep[] = [
  {
    title: 'One small corpus, one persistent world',
    body: <><p>Our training corpus contains these word types: <code>sunset</code>, <code>sunsets</code>, <code>sunrise</code>, <code>sunlit</code> and <code>sunbeam</code>. The count beside each word tells us how often it occurs. A language model cannot look up a whole sentence as one object: it needs a sequence of vocabulary pieces, each represented by an integer.</p><p>Those pieces are called <strong>tokens</strong>. We will build a tiny character-level Byte Pair Encoding (BPE) tokenizer from this same corpus. Every step keeps these words in view while their pieces change.</p></>,
    stage: <WorldMovie />,
    takeaway: 'A tokenizer turns text into a sequence of vocabulary pieces; BPE learns those pieces from repeated patterns.',
  },
  {
    title: 'Why not one token per word—or per character?',
    body: <><p>A whole-word vocabulary has only the words it saw during training. The new word <code>sunbeams</code> is missing, so that tokenizer has no entry for it. At the other extreme, spelling it one character at a time always works here, but makes a long sequence.</p><p>Attention compares token positions pairwise, so its main score matrix has n × n entries for a sequence of n tokens; doubling n makes four times as many pairs. BPE looks for a middle ground: frequent adjacent pieces can become one reusable token, while unfamiliar words can still be assembled from smaller pieces.</p></>,
    stage: <VocabularyMovie />,
    takeaway: 'Whole-word vocabularies can miss new words; character vocabularies make sequences long.',
  },
  {
    title: 'Count adjacent pairs',
    body: <><p>BPE starts by splitting each training word into characters. It counts every pair of neighbors, adding the word's frequency each time that pair appears. In symbols, <code>count(a,b) = Σᵢ frequencyᵢ × occurrences(a,b in wordᵢ)</code>. A pair's contribution is its word's frequency multiplied by how often it appears there.</p><p>The highest-count pair is merged into one new symbol everywhere it occurs. The corpus is then recounted, because a merge changes which neighbors are adjacent. Repeating this greedy step builds a vocabulary from the data. When counts tie, this toy uses alphabetical order so the run is deterministic.</p></>,
    stage: <BpeMovie />,
    takeaway: 'BPE repeatedly merges the most frequent adjacent pair, then recounts the changed sequences.',
  },
  {
    title: 'Make one merge and measure the change',
    body: <><p>Use the slider to choose how many learned merges to apply. Each step combines one pair into a larger piece. The same corpus rows stay on screen, and the weighted token total is recalculated from their current segmentation.</p><p>Notice the trade-off in the live counts: more merges grow the vocabulary, while repeated patterns take fewer tokens. The algorithm does not understand that a piece means “sun”; it only sees adjacent-pair frequency.</p></>,
    stage: <MergeMovie />,
    takeaway: 'A merge trades one larger vocabulary entry for fewer corpus tokens wherever the pair repeats.',
  },
  {
    title: 'Frequency changes what gets learned',
    body: <><p>Change how many times <code>sunbeam</code> occurs in the training corpus. Its letters now contribute that many times to every pair count. Because BPE is greedy, changing one frequency can change which pair wins first and every merge that follows.</p><p>This is why tokenizer training data matters. A vocabulary reflects its corpus frequencies; it is not a hand-built dictionary of the most meaningful word parts.</p></>,
    stage: <FrequencyMovie />,
    takeaway: 'The learned merge order depends on weighted pair counts in the training corpus.',
  },
  {
    title: 'Encode a word the corpus never saw',
    body: <><p>Now run the learned merge rules, in their learned order, over a new word. If the training merges created reusable pieces, some of the new word can be covered by them; the remaining letters stay as smaller tokens.</p><p>This is the central subword advantage: the word itself can be new while its parts are known. Our toy tokenizer starts from characters, so it can always fall back to those characters. Production tokenizers often start from bytes, which can represent any input byte sequence.</p></>,
    stage: <EncodeMovie />,
    takeaway: 'Apply learned merges in order; unseen text can still be encoded from known smaller pieces.',
  },
  {
    title: 'Tokens become integer IDs',
    body: <><p>A model receives token IDs, not the printed token strings. The initial characters receive IDs, and each learned merge adds another vocabulary entry with its own ID. The scene shows the actual IDs assigned by this run and the IDs produced for the new word.</p><p>IDs are labels for rows in a model's embedding table. The ID number itself has no meaning or ordering: changing the tokenizer vocabulary changes the mapping, so a model and tokenizer must stay paired.</p></>,
    stage: <IdMovie />,
    takeaway: 'The tokenizer maps each piece to an integer ID that indexes the model’s embedding table.',
  },
  {
    title: 'What this toy algorithm leaves out',
    body: <><p>Our example deliberately uses five words, character symbols, and word boundaries. Real tokenizers add normalization and pre-tokenization rules, and many modern systems operate on UTF-8 bytes so every input can be represented. BPE is one subword method; WordPiece and unigram tokenization learn or select pieces differently.</p><p>A larger vocabulary can shorten sequences, but it also means more embedding rows and output classes. A small or poorly matched corpus can fragment some languages, code, or rare names. In production, measure the exact tokenizer and revision used by the model; character count is not a reliable token count.</p></>,
    stage: <BpeMovie />,
    takeaway: 'Tokenizer quality depends on the algorithm, normalization, vocabulary, and training data.',
  },
  {
    title: 'Interview check',
    body: <><h3>How does BPE choose a merge?</h3><p>It counts adjacent symbol pairs across the training corpus, weighted by word frequency, merges the most frequent pair, then recounts. Our scene’s highlighted pair and count come from those computed frequencies.</p><h3>Why use subwords instead of whole words or characters?</h3><p>Whole words cannot directly represent unseen vocabulary entries; characters create long sequences. Our <code>sunbeams</code> trace shows how learned pieces and character fallback cover a new word.</p><h3>Why can one corpus change the tokenizer?</h3><p>Pair frequencies determine the greedy merge order. Increasing <code>sunbeam</code> changes those counts, which can change later merges as well.</p><h3>What does a token ID mean?</h3><p>It is an index into the model’s embedding table, not a numeric measure of meaning. The ID mapping must match the tokenizer used to train or serve the model.</p><h3>What is a practical tokenizer failure to watch for?</h3><p>Underrepresented text can fragment into many pieces and consume context. Count real requests with the exact model tokenizer; do not estimate from visible characters.</p></>,
    stage: <EncodeMovie />,
    takeaway: 'Explain the merge rule, the sequence-length trade-off, ID mapping, and corpus-dependent failure modes.',
  },
  {
    title: 'Recap: corpus to IDs',
    body: <><p>Replay the full story on the same five words. BPE starts with characters, counts weighted neighboring pairs, merges the strongest pair one step at a time, and grows a vocabulary. It then applies those rules to unseen text and maps the resulting pieces to IDs.</p><p>The consequence is visible in both places that matter: the pieces covering each word and the number of tokens the corpus uses. That sequence of IDs is the text the language model actually receives.</p></>,
    stage: <RecapMovie />,
    takeaway: 'Text → pieces → token IDs. The learned vocabulary sets the model’s input sequence.',
  },
];

export default function LlmTokenization({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
