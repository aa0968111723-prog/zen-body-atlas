"""Attach a citation to every micro-scale fact (content.json micro.levels[*].facts) -> src/data/generated/micro_cites.json
status: 'verified' = number/claim checked against the cited source page in this build (2026-11-29);
        'cited'    = bibliographic citation (textbook) not re-read online this build."""
import json
S = {
 'sender2016': ('Sender R, Fuchs S, Milo R. Revised Estimates for the Number of Human and Bacteria Cells in the Body. PLoS Biol 2016;14:e1002533', 'https://doi.org/10.1371/journal.pbio.1002533'),
 'os-18-3': ('OpenStax A&P 2e, 18.3 Erythrocytes', 'https://openstax.org/books/anatomy-and-physiology-2e/pages/18-3-erythrocytes'),
 'os-19-1': ('OpenStax A&P 2e, 19.1 Heart Anatomy', 'https://openstax.org/books/anatomy-and-physiology-2e/pages/19-1-heart-anatomy'),
 'os-19-4': ('OpenStax A&P 2e, 19.4 Cardiac Physiology', 'https://openstax.org/books/anatomy-and-physiology-2e/pages/19-4-cardiac-physiology'),
 'os-23-6': ('OpenStax A&P 2e, 23.6 Accessory Organs in Digestion', 'https://openstax.org/books/anatomy-and-physiology-2e/pages/23-6-accessory-organs-in-digestion-the-liver-pancreas-and-gallbladder'),
 'os-4-1': ('OpenStax A&P 2e, 4.1 Types of Tissues', 'https://openstax.org/books/anatomy-and-physiology-2e/pages/4-1-types-of-tissues'),
 'os-10-7': ('OpenStax A&P 2e, 10.7 Cardiac Muscle Tissue', 'https://openstax.org/books/anatomy-and-physiology-2e/pages/10-7-cardiac-muscle-tissue'),
 'nigms': ('NIGMS. Inside the Cell (NIH Pub. No. 05-1051), ch.1 "An Owner\'s Guide to the Cell"', 'https://web.archive.org/web/2017/https://publications.nigms.nih.gov/insidethecell/'),
 'alberts-26834': ('Alberts B, et al. Molecular Biology of the Cell, 4th ed. 2002. "Chromosomal DNA and Its Packaging in the Chromatin Fiber"', 'https://www.ncbi.nlm.nih.gov/books/NBK26834/'),
 'alberts-26871': ('Alberts B, et al. Molecular Biology of the Cell, 4th ed. 2002. "The Lipid Bilayer"', 'https://www.ncbi.nlm.nih.gov/books/NBK26871/'),
 'alberts-26907': ('Alberts B, et al. Molecular Biology of the Cell, 4th ed. 2002. "The Compartmentalization of Cells"', 'https://www.ncbi.nlm.nih.gov/books/NBK26907/'),
 'nhgri-gene': ('NHGRI Talking Glossary: Gene', 'https://www.genome.gov/genetics-glossary/Gene'),
 'nhgri-chrom': ('NHGRI Talking Glossary: Chromosome', 'https://www.genome.gov/genetics-glossary/Chromosome'),
 'nhgri-telo': ('NHGRI Talking Glossary: Telomere', 'https://www.genome.gov/genetics-glossary/Telomere'),
 'ihgsc2001': ('International Human Genome Sequencing Consortium. Initial sequencing and analysis of the human genome. Nature 2001;409:860–921', 'https://doi.org/10.1038/35057062'),
 'davey2002': ('Davey CA, et al. Solvent mediated interactions in the structure of the nucleosome core particle at 1.9 Å resolution. J Mol Biol 2002;319:1097–1113 (147 bp)', 'https://doi.org/10.1016/S0022-2836(02)00386-8'),
 'luger1997': ('Luger K, et al. Crystal structure of the nucleosome core particle at 2.8 Å resolution. Nature 1997;389:251–260 (histone octamer)', 'https://doi.org/10.1038/38444'),
 'ou2017': ('Ou HD, et al. ChromEMT: Visualizing 3D chromatin structure and compaction in interphase and mitotic cells. Science 2017;357:eaag0025', 'https://doi.org/10.1126/science.aag0025'),
 'watson1953': ('Watson JD, Crick FHC. Molecular structure of nucleic acids. Nature 1953;171:737–738 (3.4 Å per residue; ~20 Å diameter)', 'https://doi.org/10.1038/171737a0'),
 'moyzis1988': ('Moyzis RK, et al. A highly conserved repetitive DNA sequence, (TTAGGG)n, present at the telomeres of human chromosomes. PNAS 1988;85:6622–6626', 'https://doi.org/10.1073/pnas.85.18.6622'),
 'sfeir2012': ('Sfeir A. Telomeres at a glance. J Cell Sci 2012;125:4173–4178', 'https://doi.org/10.1242/jcs.106831'),
 'cesare2010': ('Cesare AJ, Reddel RR. Alternative lengthening of telomeres. Nat Rev Genet 2010;11:319–330', 'https://doi.org/10.1038/nrg2763'),
 'griffith1999': ('Griffith JD, et al. Mammalian telomeres end in a large duplex loop. Cell 1999;97:503–514', 'https://doi.org/10.1016/S0092-8674(00)80760-6'),
 'shay2019': ('Shay JW, Wright WE. Telomeres and telomerase: three decades of progress. Nat Rev Genet 2019;20:299–309', 'https://doi.org/10.1038/s41576-019-0099-1'),
 'erickson2009': ('Erickson HP. Size and shape of protein molecules at the nanometer level determined by sedimentation, gel filtration, and electron microscopy. Biol Proced Online 2009;11:32–51', 'https://doi.org/10.1007/s12575-009-9008-x'),
 'calc': ('本站計算（算式寫在句中）', None),
}
F = {  # level id -> per-fact [source ids], aligned with facts order
 'body': [['sender2016'], ['sender2016'], ['os-18-3']],
 'organ-heart': [['os-19-1'], ['os-19-1'], ['os-19-4', 'calc']],
 'organ-liver': [['os-23-6'], ['os-23-6']],
 'tissue': [['os-4-1'], ['os-10-7'], ['os-23-6']],
 'cell': [['nigms'], ['alberts-26834', 'calc'], ['ihgsc2001', 'nhgri-chrom']],
 'organelle': [['nigms'], ['alberts-26871'], ['alberts-26871']],
 'chromosome': [['nhgri-chrom'], ['alberts-26834'], ['alberts-26834']],
 'nucleosome': [['alberts-26834', 'luger1997'], ['ou2017']],
 'dna': [['ihgsc2001', 'watson1953', 'calc'], ['watson1953'], ['nhgri-gene']],
 'telomere': [['nhgri-telo'], ['sfeir2012', 'cesare2010'], ['shay2019'], ['nhgri-chrom', 'calc']],
 'gene': [['nhgri-gene'], ['nhgri-gene']],
 'protein': [['nhgri-gene'], ['nhgri-gene']],
 'atom': [['alberts-26907'], ['calc']],
}
P = {  # part-level numeric claims
 'nucleosome': {'繞核小體的 DNA': ['davey2002'], '組蛋白八聚體': ['luger1997'], '30 nm 纖維（經典模型）': ['ou2017']},
 'telomere': {'TTAGGG 重複': ['moyzis1988'], 't-loop': ['griffith1999'], '端粒酶': ['shay2019']},
 'protein': {'三級結構': ['erickson2009']},
 'organelle': {'核糖體': ['alberts-26907'], '細胞膜': ['alberts-26871']},
 'dna': {'鹼基對與氫鍵': ['watson1953']},
}
VERIFIED = {'sender2016', 'os-18-3', 'os-19-1', 'os-19-4', 'os-23-6', 'nhgri-gene', 'nhgri-chrom', 'nhgri-telo', 'davey2002', 'luger1997', 'moyzis1988', 'griffith1999', 'calc'}
c = json.load(open('../../src/data/generated/content.json'))
for l in c['micro']['levels']:
    assert len(F[l['id']]) == len(l['facts']), (l['id'], len(l['facts']))
json.dump(dict(sources={k: dict(title=t, url=u, checked='content' if k in VERIFIED else 'link') for k, (t, u) in S.items()}, facts=F, parts=P),
          open('../../src/data/generated/micro_cites.json', 'w'), ensure_ascii=False, separators=(',', ':'))
n = sum(len(v) for v in F.values()); print('facts', n)
