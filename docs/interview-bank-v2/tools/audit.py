"""Coverage audit: route each catalogue question to a topic/discipline, check whether the existing bank already covers it."""
import json, re, os, collections
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
H = os.path.dirname(os.path.abspath(__file__))
BANK = '/home/ravivarma/Documents/DREAM_PROJECT/neuralmastery/platform-vite-pilot/src/data/interviewPractice.json'
bank = json.load(open(BANK)); cat = json.load(open(f'{H}/catalog.json'))
ex = [(t['id'], q['title'] + ' ' + ' '.join(q.get('keyPoints', []))) for t in bank['topics'] for q in t['questions']]

# routing: (target, regex on question text). First match wins. Existing topic ids + new discipline ids.
ROUTE = [
 ('tokenization-decoding', r'token|vocab|bpe|decod|beam|temperature|greedy|top-?[kp]\b|sampling'),
 ('inference-serving', r'inference|latency|throughput|batch(ing)? |serving|kv cache|speculative|flash attention|engine'),
 ('gpu-memory-quantization', r'quantiz|gpu memory|qlora|fp16|bf16|int8|mixed precision'),
 ('post-training', r'fine-?tun|lora|peft|rlhf|dpo|alignment|preference|instruction tun|pretrain'),
 ('transformers', r'transformer|attention|positional|encoder|decoder|embedding layer|layer norm|residual|mixture-of-experts|moe|scaling law'),
 ('prompting-structured-output', r'prompt|few-shot|chain-of-thought|cot\b|in-context|json'),
 ('rag', r'\brag\b|retriev|vector (db|database|store)|chunk|rerank'),
 ('evaluation', r'evaluat|metric|bleu|rouge|perplexity|hallucinat'),
 ('agents', r'\bagent'),
 ('deep-learning', r'neural|activation|relu|sigmoid|dropout|backprop|learning rate|adam\b|sgd|optimi[sz]er|cnn|convolution|pooling|rnn|lstm|batch norm|weights|augmentation|transfer learning|epoch|vanishing'),
 ('math-classical-ml', r'regression|classification|tree|forest|boost|cluster|k-means|kmeans|pca|svd|dimensional|overfit|bias|variance|cross-validation|precision|recall|roc|auc|regulari[sz]|feature|normal distribution|probabil|statistic|hypothesis|p-value|recommender|ranking|time series|svm|naive bayes|knn|gradient descent'),
 ('production-mlops', r'mlops|model (deploy|monitor|registry|serving)|drift|retrain|feature store|experiment tracking|ml pipeline|a/b'),
 # new disciplines
 ('cloud-infrastructure', r'kubernetes|\bk8s\b|\bpods?\b|docker|container|terraform|ansible|helm|ci/?cd|jenkins|pipeline|argo|aws|azure|gcp|cloud|\bec2\b|\bs3\b|\biam\b|deployment'),
 ('observability-sre', r'monitor|observab|prometheus|grafana|logging|logs?\b|alert|\bsre\b|\bslo\b|\bsla\b|incident|metrics|tracing|chaos'),
 ('security-engineering', r'secur|encrypt|tls|ssl|certificate|authenticat|authori[sz]|oauth|jwt|vulnerab|xss|csrf|injection|firewall|secret'),
 ('cs-fundamentals', r'process|thread|kernel|memory|linux|signal|file system|inode|system call|tcp|udp|\bdns\b|http|network|socket|\bip\b|osi|subnet|load balanc|sql|database|index|transaction|acid|normaliz|join'),
 ('distributed-systems', r'distributed|consisten|cap theorem|replicat|shard|partition|cach(e|ing)|queue|kafka|scal(e|ab)|availability|microservice|consensus|cdn|rate limit'),
 ('data-engineering', r'etl|elt|warehouse|data lake|spark|hadoop|hive|airflow|streaming|batch processing|schema|parquet|data model|olap|oltp|dimension|fact table|bigquery|snowflake|data quality'),
 ('dsa', r'array|string|linked list|stack|queue|hash|tree|heap|graph|trie|binary search|sort|dynamic programming|recursion|interval|matrix|bit|geometry|math'),
 ('software-engineering', r'design pattern|solid|oop|object|class|inherit|test|refactor|code review|git|version control|api design|clean code|python'),
]
def route(c):
    t = c['q'].lower()
    if c['repo'] == 'yangshun/tech-interview-handbook': return 'dsa'
    if c['repo'] == 'OBenner/data-engineering-interview-questions':
        return 'data-engineering' if re.search(ROUTE[-3][1], t) else ('cs-fundamentals' if re.search(r'sql|database|index|join|transaction', t) else None)
    if c['repo'] == 'bregman-arie/devops-exercises':
        m = {'kubernetes':'cloud-infrastructure','containers':'cloud-infrastructure','terraform':'cloud-infrastructure','aws':'cloud-infrastructure','gcp':'cloud-infrastructure','azure':'cloud-infrastructure','cicd':'cloud-infrastructure','cloud':'cloud-infrastructure','ansible':'cloud-infrastructure','argo':'cloud-infrastructure',
             'linux':'cs-fundamentals','os':'cs-fundamentals','dns':'cs-fundamentals','databases':'cs-fundamentals','sql':'cs-fundamentals','security':'security-engineering','observability':'observability-sre','sre':'observability-sre','grafana':'observability-sre','datadog':'observability-sre','chaos_engineering':'observability-sre',
             'software_development':'software-engineering','python':'software-engineering','git':'software-engineering','kafka':'distributed-systems','programming':'software-engineering'}
        return m.get(c['diff'])
    if c['repo'] == 'donnemartin/system-design-primer': return 'distributed-systems'
    for k, r in ROUTE:
        if re.search(r, t): return k
    return None
vec = TfidfVectorizer(stop_words='english', ngram_range=(1, 2), sublinear_tf=True).fit([e[1] for e in ex] + [c['q'] for c in cat])
E = vec.transform([e[1] for e in ex]); C = vec.transform([c['q'] for c in cat])
S = cosine_similarity(C, E)
out = collections.defaultdict(lambda: {'covered': 0, 'gaps': []})
for i, c in enumerate(cat):
    k = route(c)
    if not k: continue
    best = S[i].max(); c['target'] = k; c['best'] = round(float(best), 2); c['match'] = ex[S[i].argmax()][1][:90]
    if best >= 0.18: out[k]['covered'] += 1
    else: out[k]['gaps'].append(c)
json.dump({k: v for k, v in out.items()}, open(f'{H}/audit.json', 'w'), indent=0)
for k, v in sorted(out.items(), key=lambda x: -len(x[1]['gaps'])):
    print(f"{k:28s} covered={v['covered']:4d} gaps={len(v['gaps']):4d}")
