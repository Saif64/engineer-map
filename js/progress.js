// Keep progress links local and validate all three maps without downloading the other lessons.
export const topicIds = new Set(`
threads io race dstruct linux
tap dns tcp tls http latency lb realtime
anatomy contract idem states mono styles
model index plans tx iso ledger dbchoice migrate engines
trade frame read coupling write domain
gap review spec tests pinject llm agents evals
partial retry breaker queueing cache repl shard cap log outbox limit quorum raft clocks
method estimate ladder dpay dshort dsync dfeed dchat region
lab threat crypto tokens oauth access inject xss ssrf abuse mobile supply killchain detect
container deliver observe pctl slo incident debug k8s cloud backup
mproc mlife mdeath mmem mbg mbatt mipc mbuild
mmain mframe mstart mlist mimage mprofile mlayout manim mgpu msize
mloop mcancel mstale mactor mstream mdeadlock
mstate mflow merr mlayers mnav mmod mdi mforms mplat mdesignsys mlegacy
ftree fpipe fisolate fchannel fengine fembed fcompile
mradio mretry mpush mpay mrt mbff
mstore mcache moff mconf mmig mdelta mfiles mcrdt
mmodel mlab mrev mhook mkeys mleak mtoken mpin mlink mweb mattest mperm mfraud mpriv msdk
mtest mfake mdevice ma11y ml10n mgolden
msign mrelease mflag mcompat mcrash mvitals mci mstorepol manalytics
mmethod mdpay mdfeed mdchat mdimg mdmap mdsdk mdup
mgap mairev maispec mown mondev maiux magent
secscope secassets secmodel secevidence sectriage
secdns secports sechttp sectls seczones
secfiles secproc secwin secmemory secgroups
secauth secrecovery secsessions secoauth seckeys
secsql secxss seccsrf secssrf secuploads
secobjects secfields secbudget secsocket secpartners
secbinary secstorage seclinks secbridge secdevice
secintent secidem secrace secledger secfraud
seciam secbucket secpods secbuild secrotate
seclogs secmail secrules sechunt seccontain
secllm secprivacy seciot secresil secpatch
seccase secjoin seccause secretest secreport
`.trim().split(/\s+/));

// Refresh before a change so an older tab does not replace newer results on another map.
export function progressStore(warn) {
  const key = 'engineer-map';
  let values = {}, pending = {};
  function refresh() {
    try {
      const stored = JSON.parse(localStorage.getItem(key)) || {};
      values = Object.fromEntries(Object.entries(stored).filter(([id, n]) => topicIds.has(id) && (n === 1 || n === 2)));
      for (const [id, n] of Object.entries(pending)) change(id, n);
    } catch { /* Storage is unavailable. Keep the current session in memory. */ }
  }
  function change(id, n) {
    if (n) values[id] = n;
    else delete values[id];
    pending[id] = n;
  }
  function write(next) {
    try {
      localStorage.setItem(key, JSON.stringify(next));
      values = next;
      pending = {};
      return true;
    } catch {
      warn('This browser won’t save progress. Use the phone button to keep a link.');
      return false;
    }
  }
  refresh();
  return {
    key, refresh,
    level: id => values[id] || 0,
    set(id, n) {
      refresh();
      change(id, n);
      return write(values);
    },
    clear: () => write({}),
    link() {
      refresh();
      return Object.entries(values).map(([id, n]) => id + '-' + n).join('.');
    },
    import(text) {
      refresh();
      for (const entry of text.split('.')) {
        const m = /^([a-z0-9]{2,12})-([12])$/.exec(entry);
        if (m && topicIds.has(m[1]) && +m[2] > (values[m[1]] || 0)) change(m[1], +m[2]);
      }
      const count = Object.keys(pending).length;
      return count && !write(values) ? null : count;
    },
  };
}
