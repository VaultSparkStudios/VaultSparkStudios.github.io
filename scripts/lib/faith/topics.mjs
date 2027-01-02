// Passages people look for, by what they need. Only the references are ours: the build takes the words from the verified text.
export const TOPICS = [
  ['worry', 'Worry and fear', ['PHP 4:6-7', 'MAT 6:34', 'ISA 41:10', 'PSA 56:3', '1PE 5:6-7']],
  ['grief', 'Grief', ['PSA 34:18', 'MAT 5:4', 'JHN 11:25-26', 'PSA 23:4', 'REV 21:4']],
  ['hope', 'Hope', ['LAM 3:22-23', 'ROM 15:13', 'JER 29:11', 'ISA 40:30-31', 'HEB 11:1']],
  ['peace', 'Peace', ['JHN 14:27', 'ISA 26:3', 'JHN 16:33', 'PSA 4:8', 'ROM 12:18']],
  ['love', 'Love', ['1CO 13:4-7', 'JHN 3:16', '1JN 4:7-8', 'ROM 8:38-39', 'JHN 13:34-35']],
  ['forgiveness', 'Forgiveness', ['1JN 1:9', 'EPH 4:32', 'PSA 103:11-12', 'COL 3:12-13', 'LUK 6:37']],
  ['strength', 'Strength and courage', ['JOS 1:9', 'PHP 4:13', 'PSA 46:1', '2CO 12:9', 'EPH 6:10-11']],
  ['guidance', 'Guidance', ['PRO 3:5-6', 'PSA 119:105', 'JAS 1:5', 'PSA 32:8', 'ISA 30:20-21']],
  ['thanks', 'Thanks', ['1TH 5:16-18', 'PSA 100:4-5', 'PSA 107:1', 'COL 3:17', 'JAS 1:17']],
  ['prayer', 'Prayer', ['MAT 6:9-13', 'MAT 7:7-8', 'ROM 8:26', 'JAS 5:16', 'JER 33:3']],
  ['justice', 'Justice and kindness', ['MIC 6:8', 'ISA 1:17', 'PRO 31:8-9', 'MAT 25:40', 'GAL 6:9-10']],
  ['work', 'Work and money', ['COL 3:23-24', 'MAT 6:19-21', 'PRO 16:3', '1TI 6:10', 'HEB 13:5']],
].map(([id, name, passages]) => ({ id, name, passages: passages.map(p => { const [, book, chapter, from, to] = p.match(/^(\S+) (\d+):(\d+)(?:-(\d+))?$/); return { book, chapter: Number(chapter), from: Number(from), to: Number(to || from) }; }) }));
