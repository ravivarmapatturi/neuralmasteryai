import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { AdjMovie, BfsMovie, DegMovie, GraphMovie } from '../three/learn/GmlfMovies1';
import { EigMovie, LapMovie, PrMovie, SqMovie } from '../three/learn/GmlfMovies2';
import { BoardMovie, LpMovie, TaskMovie, WalkMovie } from '../three/learn/GmlfMovies3';
import {
  A2, BFS, CO_SHARE, COOC, COOC_TOT, DEG, DEGSUM, DIAM, EDGES, FIED, HAND, LAMBDA, M, N, NAMES, NBR_MEAN, NONEDGES, PR, PRF, PRITER, READ_MEAN, SEED, STRENGTH, TRI, WLEN, WPN, f2, f3, lpScore, rankH,
} from '../three/learn/gmlfStoryData';

const FLOW = ['The graph', 'Matrix and list', 'Degree', 'Paths, BFS', 'Two-hop counts', 'Centrality', 'Laplacian', 'Spectral cut', 'Features, tasks', 'Link scores', 'Random walks', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="graph ml fundamentals flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const sDG = lpScore(3, 6), rJ = rankH('jac'), rA = rankH('aa'), nbC = NBR_MEAN(2);
const nZero = NONEDGES.filter(([i, j]) => lpScore(i, j).n === 0).length;

const STEPS: LessonStep[] = [
  {
    title: 'One tiny graph: nodes and edges',
    body: (
      <>
        <p className="lsn-definition"><b>Graph machine learning</b> learns from data shaped as <b>nodes</b> (things) joined by <b>edges</b> (links between them): people and friendships, atoms and bonds, pages and hyperlinks.</p>
        <p><b>In plain words:</b> a graph is a list of things plus a list of which pairs are linked, and the learning tools below read that list of links.</p>
        <p>{`Everything in this lesson uses one made-up graph: ${N} nodes named A to G and ${M} edges (${EDGES.map(([a, b]) => 'ABCDEFG'[a] + 'ABCDEFG'[b]).join(', ')}). It has two tight groups, A, B, C and D, E, F, G, tied together by the single edge C to D. Each scene first counts or computes one thing on this graph by hand, then shows it, then states the general rule.`}</p>
        <p>{`Edges can also have a direction (who follows whom) or a weight (how strong the tie is). With the made-up weights in the second scene, node C's three edges weigh 1, 2 and 1, so its total weight is ${STRENGTH[2]}. The plain graph is the base case; these are small additions.`}</p>
      </>
    ),
    stage: at(0, <GraphMovie />),
    takeaway: `${N} nodes and ${M} edges; edges may be directed or weighted.`,
  },
  {
    title: 'Adjacency matrix and adjacency list',
    body: (
      <>
        <p>A computer needs the graph as numbers. The <b>adjacency matrix</b> A has one row and one column per node, with a 1 where two nodes are linked and a 0 where they are not. Row C reads (1, 1, 0, 1, 0, 0, 0): C is linked to A, B and D.</p>
        <Tex block>{String.raw`A_{ij} = \begin{cases} 1 & \text{if } i \text{ and } j \text{ are linked} \\ 0 & \text{otherwise} \end{cases}`}</Tex>
        <p>{`For an undirected graph the matrix is its own mirror image, A[i][j] = A[j][i]. A weighted graph puts the weight in place of the 1, and a directed one fills only the cell for the direction of the arrow. The <b>adjacency list</b> stores the same graph by keeping, for every node, just its neighbours: ${DEGSUM} entries here, against ${N * N} cells in the matrix. Most real graphs have far more zeros than ones, so lists save memory, while matrices make the matrix products later in this lesson easy.`}</p>
      </>
    ),
    stage: at(1, <AdjMovie />),
    takeaway: 'Matrix: a grid of 0 and 1, symmetric if undirected. List: neighbours only.',
  },
  {
    title: 'Degree: how connected is a node?',
    body: (
      <>
        <p>The <b>degree</b> of a node is the number of edges touching it, which is also the sum of its matrix row. Row C adds to 3, and counting C&rsquo;s edges on the picture (CA, CB, CD) gives 3 again.</p>
        <p>{`All seven degrees are ${DEG.join(', ')} and they add up to ${DEGSUM}, which is exactly twice the ${M} edges, because every edge has two ends. That check is a quick way to catch a typo in an edge list.`}</p>
        <p>In real networks the degrees are very uneven: a few hubs with thousands of links, and a crowd of nodes with one or two. Our tiny graph has no hub (the largest degree is 3), so its degree distribution is just two bars.</p>
      </>
    ),
    stage: at(2, <DegMovie />),
    takeaway: `Degree = row sum; here ${DEG.join(', ')}, total ${DEGSUM} = 2 × ${M}.`,
  },
  {
    title: 'Paths and breadth-first search',
    body: (
      <>
        <p>A <b>path</b> is a chain of edges from one node to another. To find the shortest one, <b>breadth-first search (BFS)</b> explores in rings: first the start, then everything one edge away, then two edges away, and so on, using a queue so nodes are taken in the order they were found.</p>
        <p>{`From A the rings are: B and C at distance 1, D at 2, E and F at 3, G at 4. To read off the route to G you remember who found each node: G was found by E, E by D, D by C, C by A, so the path is A, C, D, E, G with ${BFS.dist[6]} edges. The longest shortest distance over all pairs of nodes is ${DIAM}; that number is the graph’s <b>diameter</b>.`}</p>
        <p>The point for machine learning is locality: a node mostly matters to the nodes within a few steps, and BFS is how you find those.</p>
      </>
    ),
    stage: at(3, <BfsMovie />),
    takeaway: `BFS from A reaches G in ${BFS.dist[6]} steps; the diameter is ${DIAM}.`,
  },
  {
    title: 'Neighbourhoods and A squared',
    body: (
      <>
        <p>The <b>neighbourhood</b> of a node is the set of nodes one edge away. Multiplying the adjacency matrix by itself finds the two-step neighbourhood: entry (i, j) of A² counts the walks of length two from i to j.</p>
        <Tex block>{String.raw`(A^2)_{ij} = \sum_k A_{ik}\,A_{kj}`}</Tex>
        <p>{`For A to D only one term survives: A is linked to C, and C is linked to D, so the entry is ${A2[0][3]}. On the diagonal the walk goes out and straight back, so (A²)[i][i] equals the degree of i. Raising to the third power and adding the diagonal counts closed three-step walks, and dividing by 6 gives the number of triangles: ${TRI} here (ABC, DEF and EFG).`}</p>
        <p>Message passing in a graph neural network does this same arithmetic when a node collects information from neighbours of neighbours; the <a href="/docs/deep-learning/advanced-architectures">advanced architectures lesson</a> builds graph convolution, attention and GraphSAGE on exactly this idea.</p>
      </>
    ),
    stage: at(4, <SqMovie />),
    takeaway: `(A²)[A][D] = 1 (the walk A, C, D); A³ trace / 6 = ${TRI} triangles.`,
  },
  {
    title: 'Centrality: which nodes matter?',
    body: (
      <>
        <p><b>Centrality</b> scores how important a node is. The simplest is degree centrality, the degree divided by the largest possible, N − 1 = 6. Here C, D, E and F all tie at 0.500, which is not very informative.</p>
        <p><b>PageRank</b> asks a better question: if a surfer follows random links, where do they spend their time? Every node starts with 1/7 of the rank. Each round, a node splits its rank evenly among its neighbours, and each node receives the shares sent to it; a fraction of 0.15 is spread over all nodes so the surfer can jump anywhere.</p>
        <Tex block>{String.raw`PR(v) = \frac{1-d}{N} + d \sum_{u \in \mathcal{N}(v)} \frac{PR(u)}{\deg(u)}, \quad d = 0.85`}</Tex>
        <p>{`By hand, in round 1 C receives ${f3(1 / 14)} + ${f3(1 / 14)} + ${f3(1 / 21)} = ${f3(2 / 14 + 1 / 21)} and becomes ${f3(PR[1][2])}. After ${PRITER} rounds the values stop moving: C ${f3(PRF[2])}, D ${f3(PRF[3])}, E and F ${f3(PRF[4])}. C leads because two of its three neighbours, A and B, have only two links each and so send it half their rank.`}</p>
      </>
    ),
    stage: at(5, <PrMovie />),
    takeaway: `PageRank settles in ${PRITER} rounds; C ${f3(PRF[2])} leads where degree ties.`,
  },
  {
    title: 'The graph Laplacian L = D − A',
    body: (
      <>
        <p>Put the degrees on the diagonal of a matrix D, subtract the adjacency matrix, and you get the <b>graph Laplacian</b>.</p>
        <Tex block>{String.raw`L = D - A`}</Tex>
        <p>Row C is (−1, −1, 3, −1, 0, 0, 0): a 3 for its degree and a −1 for each neighbour. Every row sums to zero, so multiplying L by a vector of all ones gives zero.</p>
        <p>The reason L is useful is what it measures. Give every node a number x; then the score x·Lx equals the sum, over edges, of the squared difference between the two ends. With x = 1 on A, B, C and 0 on the rest, only the edge C–D joins a 1 to a 0, so the score is exactly 1. A split that cuts few edges scores low, which is the doorway to clustering.</p>
      </>
    ),
    stage: at(6, <LapMovie />),
    takeaway: 'L = D − A; x·Lx adds (x_i − x_j)² over edges, so few cut edges means a small score.',
  },
  {
    title: 'Smallest eigenvectors and spectral clustering',
    body: (
      <>
        <p>{`An eigenvector v of L satisfies Lv = λv: the matrix only rescales it. The eigenvalues of our L are ${LAMBDA.map((v) => f2(v)).join(', ')}, found by a numerical solver and shown rounded. The zero belongs to the all-ones vector; a graph in one connected piece has exactly one zero. The next one, ${f3(LAMBDA[1])}, is small, which means some split cuts few edges.`}</p>
        <p>{`Its eigenvector, the <b>Fiedler vector</b>, can be checked by hand on row A: 2(${f3(FIED[0])}) − (${f3(FIED[1])}) − (${f3(FIED[2])}) = ${f3(2 * FIED[0] - FIED[1] - FIED[2])} on one side and ${f3(LAMBDA[1])} × ${f3(FIED[0])} = ${f3(LAMBDA[1] * FIED[0])} on the other.`}</p>
        <p>The sign of each entry is a cut: negative for A, B, C and non-negative for D, E, F, G. That is <b>spectral clustering</b> in its smallest form. For more than two groups you take the few smallest eigenvectors and run k-means on the rows.</p>
      </>
    ),
    stage: at(7, <EigMovie />),
    takeaway: `λ₂ = ${f3(LAMBDA[1])}; signs of its eigenvector split {A, B, C} from {D, E, F, G}.`,
  },
  {
    title: 'Node features and the three tasks',
    body: (
      <>
        <p>Graphs usually carry <b>features</b>: a vector per node, here a made-up pair (posts per week, years active). The three standard tasks differ in what is being labelled.</p>
        <ul className="lsn-defs">
          <li style={{ '--def': '#2563eb' } as CSSProperties}><b>Node classification</b>Label a node. Take four known labels and let each unknown node vote with its labelled neighbours: C gets 1, D and E get 0.</li>
          <li style={{ '--def': '#ea580c' } as CSSProperties}><b>Link prediction</b>Score a pair that has no edge (next step).</li>
          <li style={{ '--def': '#16a34a' } as CSSProperties}><b>Graph classification</b>{`Label a whole graph, after pooling the node rows into one vector; the plain average of all seven is (${f2(READ_MEAN[0])}, ${f2(READ_MEAN[1])}).`}</li>
        </ul>
        <p>A neighbour vote ignores features; a learned model combines a node&rsquo;s own features with the mean of its neighbours&rsquo; {`(for C, the mean of A, B, D is (${f2(nbC[0])}, ${f2(nbC[1])}))`}. Doing that inside a trained network is a graph neural network, covered in <a href="/docs/deep-learning/advanced-architectures">advanced architectures</a>.</p>
      </>
    ),
    stage: at(8, <TaskMovie />),
    takeaway: 'Node, link and graph tasks; neighbours’ features are the raw material for GNNs.',
  },
  {
    title: 'Link prediction by common neighbours',
    body: (
      <>
        <p>The simplest link predictor says: two nodes with many friends in common probably should be linked. Three scores, all computed from neighbour sets.</p>
        <Tex block>{String.raw`\text{CN} = |N(u)\cap N(v)|,\quad \text{Jaccard} = \frac{|N(u)\cap N(v)|}{|N(u)\cup N(v)|},\quad \text{AA} = \sum_{w \in N(u)\cap N(v)} \frac{1}{\ln \deg(w)}`}</Tex>
        <p>{`For D and G: the common neighbours are E and F, so CN = ${sDG.n}; the union has 3 nodes, so Jaccard = ${f3(sDG.jac)}; each shared neighbour has degree 3, so Adamic-Adar adds 1/ln 3 = 0.910 twice, ${f3(sDG.aa)}. A shared friend with few links counts more, because 1/ln 2 = 1.443 beats 1/ln 3.`}</p>
        <p>{`Scoring all ${NONEDGES.length} pairs without an edge puts D–G first on every score, and ${nZero} pairs score zero. For a fair test, hide the real edge D–F and rank it among the pairs left: Jaccard puts it at the top (${rJ.above} pairs above, ${rJ.ties - 1} tied), Adamic-Adar has ${rA.above} pair above it. A hidden bridge such as C–D would score zero, which is the limit of this idea.`}</p>
      </>
    ),
    stage: at(9, <LpMovie />),
    takeaway: `D–G: CN 2, Jaccard ${f3(sDG.jac)}, AA ${f3(sDG.aa)}; a hidden real edge ranks near the top.`,
  },
  {
    title: 'Node embeddings from random walks',
    body: (
      <>
        <p>Hand-made features are not always available. <b>DeepWalk</b> instead turns the graph into sentences: start at a node, repeatedly jump to a random neighbour, and record the nodes visited. Then it trains word2vec&rsquo;s skip-gram, with node as word, so nodes that appear near each other get similar vectors.</p>
        <p>{`By hand, with seed ${SEED}, the walk from A is ${HAND.w.map((i) => NAMES[i]).join(', ')}: each draw r picks neighbour number floor(r × degree). Using a window of 2 around C gives the training pairs (C,B), (C,A), (C,D), (C,E). Across ${WPN} walks of length ${WLEN} from every node (${WPN * N} walks), ${COOC_TOT / 2} pairs are counted; ${(CO_SHARE * 100).toFixed(1)}% of them stay inside a group, and A and G, four hops apart, never meet (${COOC[0][6]} times).`}</p>
        <p>This lesson stops short of the skip-gram training itself. To keep the numbers checkable it builds a small 2D embedding from the pair counts (positive pointwise mutual information, then the top two eigenvectors), a numerical approximation of the kind of structure skip-gram finds; the cosines show A close to B and far from G. node2vec biases the walk with two knobs to trade community-style against role-style neighbourhoods, and, like DeepWalk, can only embed nodes it has seen, which is why inductive GNNs exist.</p>
      </>
    ),
    stage: at(10, <WalkMovie />),
    takeaway: 'Walks become sentences, window pairs become training data, close nodes get close vectors.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What is the adjacency matrix and why is it symmetric?</dt><dd>A grid with a 1 where two nodes are linked. For an undirected graph the link between i and j is the same as between j and i, so A equals its transpose.</dd></dl>
        <dl className="lsn-qa"><dt>What does A² count?</dt><dd>Walks of length two. Entry (i, j) is the number of middle nodes linked to both; the diagonal is the degree, and trace(A³)/6 counts triangles.</dd></dl>
        <dl className="lsn-qa"><dt>Why PageRank over plain degree?</dt><dd>Degree counts links; PageRank counts how much rank the linking nodes have to give, so on this graph it separates C from D, E and F, which degree ties.</dd></dl>
        <dl className="lsn-qa"><dt>What do the Laplacian&rsquo;s smallest eigenvectors tell you?</dt><dd>The zero eigenvalue counts connected pieces; the next eigenvector, with a small eigenvalue, has signs that split the graph along a cut with few edges. That is spectral clustering.</dd></dl>
        <dl className="lsn-qa"><dt>How is link prediction scored without training?</dt><dd>With neighbour sets: common neighbours, Jaccard, Adamic-Adar. Hide known edges and check that they rank high; pairs with no shared neighbour score zero.</dd></dl>
        <dl className="lsn-qa"><dt>DeepWalk versus a GNN?</dt><dd>DeepWalk learns one vector per seen node from random-walk pairs and ignores features. A GNN learns a function of features and neighbours, so it can embed new nodes; see <a href="/docs/deep-learning/advanced-architectures">advanced architectures</a>.</dd></dl>
      </>
    ),
    stage: at(11, <BoardMovie />),
    takeaway: 'Matrix, degree, BFS, A², PageRank, Laplacian, scores, walks: all on one graph.',
  },
];

export default function LcGraphMlFundamentals({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
