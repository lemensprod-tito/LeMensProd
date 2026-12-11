import { motion } from "framer-motion";
import { buildContract } from "../../config/parcours";

// Met en surbrillance les [mentions à compléter].
const Brackets = ({ text }) =>
  text.split(/(\[[^\]]+\])/g).map((part, i) =>
    part.startsWith("[") ? (
      <mark key={i} className="bg-amber-200 text-amber-900 px-0.5 rounded print:bg-transparent">{part}</mark>
    ) : (
      part
    ),
  );

export default function Contrat({ plan, qty, data, slot, signature }) {
  const articles = buildContract({ plan, qty, data, slot, signature });
  return (
    <motion.article initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.05 }} transition={{ duration: 0.8, ease: "easeOut" }} className="contract-print bg-white text-neutral-900 rounded-2xl md:rounded-[2rem] p-6 md:p-12 text-[0.85rem] leading-relaxed shadow-sm">
      <h2 className="font-light text-xl md:text-2xl uppercase tracking-[0.15em] mb-1">Contrat de prestation vidéo</h2>
      <p className="text-neutral-500 mb-6">Abonnement {plan.title} · engagement 3 mois</p>
      {articles.map((a) => (
        <section key={a.title} className="mb-5">
          <h3 className="font-semibold mb-1">{a.title}</h3>
          {a.paragraphs.map((p, i) => (
            <p key={i} className="mb-1.5"><Brackets text={p} /></p>
          ))}
        </section>
      ))}
      {signature && (
        <section className="mt-6 pt-4 border-t border-neutral-300 grid gap-3 md:grid-cols-2 items-end">
          <div>
            <p className="font-semibold">Le Client : {data.name}</p>
            <p className="italic">Lu et approuvé</p>
            <img src={signature.image} alt="Signature du client" className="h-20 mt-1" />
          </div>
          <dl className="text-xs text-neutral-600">
            <dt className="inline font-semibold">Horodatage : </dt><dd className="inline">{signature.at}</dd><br />
            <dt className="inline font-semibold">Adresse IP : </dt><dd className="inline">{signature.ip}</dd><br />
            <dt className="inline font-semibold">Code à usage unique : </dt><dd className="inline">vérifié par e-mail</dd>
          </dl>
        </section>
      )}
    </motion.article>
  );
}
