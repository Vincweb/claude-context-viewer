import type { FixContext } from '../fixPrompt'
import type { CleanupFinding } from '../../shared/types'
import type { DeleteContext } from '../deletePrompt'
import type { Strings } from './en'

export const fr: Strings = {
  locale: 'fr-FR',

  titles: {
    cleanup: 'Ménage — Claude Context Viewer',
    welcome: 'Claude Context Viewer — chaque couche qu’une session charge',
    projects: 'Projets — Claude Context Viewer',
    project: 'Projet — Claude Context Viewer',
    session: 'Couches de la session — Claude Context Viewer',
  },

  header: {
    project: 'projet',
    cleanup: 'ménage',
    changeFolder: 'changer de dossier',
  },

  footer: {
    license: 'licence MIT',
    author: 'par Vincent Caudron',
    language: 'Langue',
    localOnly: 'lit vos transcriptions en local, n’écrit rien',
  },

  theme: {
    label: 'Thème',
    names: { system: 'Suivre le système', light: 'Clair', dark: 'Sombre' },
  },

  viewer: { label: 'Affichage', rendered: 'Rendu', source: 'Source' },

  link: {
    title: 'Fichier lié',
    open: 'Suivre les liens vers les fichiers du disque',
    back: 'Retour',
    at: 'dans',
    anchor: (fragment: string) => `le lien visait #${fragment} ; le fichier entier est affiché`,
    missing: 'Rien sur le disque à ce chemin. Le lien est périmé, ou le fichier a été renommé.',
    binary: 'Ce n’est pas du texte — rien d’utile à montrer ici.',
    'too-large': 'Plus de 256 ko, le fichier n’est donc pas lu.',
    unreadable: 'Ce chemin n’a pas pu être lu.',
    directory: (n: number) => `Un dossier — ${n} entrées. Choisissez-en une pour la lire.`,
    empty: 'Un dossier vide.',
    external: 'ouvre un nouvel onglet',
  },

  ui: {
    reading: (what: string) => `Lecture ${what}…`,
    couldNotRead: 'Impossible de lire cela.',
    worktree: 'worktree',
    backToProjects: 'Tous les projets de ce dossier',
    backToProject: 'Retour à ce projet',
    backToPicker: 'Choisir un autre dossier Claude',
  },

  format: { daysAgo: (n: number) => `il y a ${n} j` },

  groups: {
    system: {
      title: 'System prompt',
      short: 'System prompt',
      hint: 'Qui Claude est censé être. Identique pour chaque session sur ce client et ce modèle.',
    },
    instructions: {
      title: 'Vos instructions',
      short: 'Vos instructions',
      hint: 'Les fichiers CLAUDE.md et l’index de la mémoire automatique — la partie que vous contrôlez.',
    },
    capabilities: {
      title: 'Ce qu’il peut utiliser',
      short: 'Capacités',
      hint: 'Schémas des outils, skills, serveurs MCP et sous-agents. Souvent la couche la plus lourde.',
    },
    session: {
      title: 'Cette session',
      short: 'Cette session',
      hint: 'Modèle, environnement, style de sortie et rappels à chaque tour.',
    },
    runtime: {
      title: 'Ajouté pendant le travail',
      short: 'Pendant le travail',
      hint: 'Fichiers lus et modifiés, listes de dossiers, plans, prompts en attente. Là où part le contexte.',
    },
  },

  welcome: {
    tagline:
      'Chaque session Claude Code s’ouvre sur une pile de contexte que vous ne voyez jamais, et remplit une fenêtre dont on n’entend parler que lorsqu’elle déborde. Cet outil lit les transcriptions sur le disque et montre les deux : la pile couche par couche, jusqu’au texte exact, et la fenêtre telle que l’API l’a mesurée, requête après requête.',
    inside: 'ce que vous y trouverez',
    finds: [
      {
        title: 'La fenêtre, mesurée',
        text: 'Ce que chaque requête a vraiment envoyé, les compactions sur la courbe, et les résultats d’outils qui pèsent le plus.',
      },
      {
        title: 'La pile, couche par couche',
        text: 'System prompt, fichiers CLAUDE.md, index de la mémoire, outils et schémas MCP : chacun pesé, chacun lisible.',
      },
      {
        title: 'La mémoire, vérifiée',
        text: 'Liens cassés, fichiers absents de l’index, MEMORY.md coupé à 200 lignes, avec le prompt qui les corrige.',
      },
    ],
    terminal: 'Aussi dans le terminal :',
    chooseFolder: 'choisir un dossier Claude',
    loadingHomes: 'des dossiers Claude de cette machine',
    default: 'par défaut',
    cowork: 'session Cowork',
    projectFolders: 'dossiers projet',
    withMemory: (n: number, when: string) => `${n} avec mémoire · dernière activité ${when}`,
    orName: 'Ou indiquer un autre dossier',
    placeholder: '~/.claude-travail',
    checking: 'Vérification…',
    open: 'Ouvrir',
    refused: 'ce dossier a été refusé',
    privacy:
      'Tout reste sur cette machine : le serveur n’écoute que sur localhost, n’écrit rien et refuse les requêtes venant d’autres pages.',
    threeThings: 'trois choses à savoir',
    threeThingsIntro:
      'Les chiffres des pages suivantes prennent leur sens avec une image de ce qu’ils mesurent : comment le prompt est assemblé, ce qu’une conversation lui fait, et ce qu’est un token.',
    lesson1: {
      title: 'Le system prompt est une pile, envoyée une fois',
      p1: 'Avant que votre premier message ne parte, Claude Code assemble un long texte et le place devant : qui est le modèle et comment il doit se comporter, puis les instructions trouvées sur le disque, puis les noms de tout ce qu’il peut utiliser, puis les faits de cette session.',
      p2a: 'Vous écrivez l’une de ces couches — ',
      p2b: ' et l’index de la mémoire. Le reste est fixé par le client, le modèle et les outils que vous avez connectés, et c’est en général la partie la plus lourde.',
    },
    lesson2: {
      title: 'Une conversation est une boîte qui se remplit',
      p1: 'Le modèle n’a aucune mémoire entre deux tours. À chaque message envoyé, toute la conversation repart : la pile de départ, tout ce que vous avez dit, tout ce que Claude a répondu, chaque fichier lu en chemin. C’est la fenêtre de contexte, et elle est finie.',
      p2: 'À mesure qu’elle se remplit, la place restante pour répondre diminue. Quand cela devient serré, Claude Code replie les tours les plus anciens en un résumé et continue à partir de là. La pile de départ ne part jamais : elle est payée à chaque tour, d’où l’intérêt d’en connaître la taille. La page d’une session dessine ce remplissage en courbe, à partir de ce que l’API a compté.',
    },
    lesson3: {
      title: 'Un token est un morceau de texte, pas un mot',
      p1: 'Les modèles lisent et écrivent en tokens — des fragments de quelques caractères que le tokenizer a appris par fréquence. Les mots courants font un token ; les mots rares, les noms et le code se cassent en plusieurs. Tout ce qu’une fenêtre contient, et tout ce que vous payez, se compte en tokens.',
    },
  },

  stack: {
    eyebrow: 'ce qu’une session porte, de haut en bas',
    hints: {
      system: 'fixé par le client et le modèle',
      instructions: 'CLAUDE.md + index mémoire',
      capabilities: 'outils, skills, MCP, sous-agents',
      session: 'modèle, dossier, style de sortie',
      runtime: 'fichiers lus et modifiés, grandit',
    },
    caption1: 'assemblé une fois, envoyé en un seul texte',
    caption2: 'devant votre premier message — avant le moindre mot',
    aria: 'Cinq couches lues de haut en bas : le system prompt, puis vos instructions, puis les capacités disponibles, puis les réglages de cette session — ces quatre-là sont assemblées une fois et envoyées en un seul texte devant votre premier message — et en dessous le contexte ajouté pendant le travail, qui ne cesse de grandir.',
  },

  assembly: {
    eyebrow: 'une requête, de haut en bas',
    toModel: '→ le modèle',
    firstMessage: 'Votre premier message',
    example: 'Où en est-on sur ce projet ?',
  },

  context: {
    eyebrow: 'une fenêtre, quatre moments',
    moments: [
      {
        label: 'la session s’ouvre',
        note: 'la pile de départ est déjà là — rien n’a encore été tapé',
      },
      {
        label: 'quelques tours plus tard',
        note: 'chaque tour ajoute votre message, la réponse et chaque fichier lu',
      },
      {
        label: 'près de la limite',
        note: 'tout repart à chaque tour — ce qui reste est la place pour répondre',
      },
      {
        label: 'après compaction',
        note: 'les vieux tours deviennent un résumé ; la pile reste, le travail continue',
      },
    ],
    compaction: '↓ compaction',
    legend: {
      startup: 'la pile de départ',
      you: 'ce que vous avez tapé',
      claude: 'ce que Claude a répondu',
      files: 'fichiers et résultats d’outils',
      summary: 'résumé des anciens tours',
      free: 'place restante pour la réponse',
    },
    aria: 'La même boîte de taille fixe quatre fois : à l’ouverture de la session, seule la pile de départ s’y trouve ; quelques tours plus tard, messages, réponses et fichiers lus la remplissent vers la droite ; près de la limite il reste peu de place ; après compaction, les anciens tours sont remplacés par un court résumé et de la place est libérée.',
  },

  token: {
    eyebrowSentence: 'une phrase, telle qu’un modèle la voit',
    pieces: [
      'Chaque',
      ' CLA',
      'UDE',
      '.md',
      ' est',
      ' token',
      'isé',
      ' avant',
      ' que',
      ' Claude',
      ' le',
      ' lise',
      '.',
    ],
    piecesFor: (pieces: number, chars: number) => [
      `${pieces} morceaux`,
      ` pour ${chars} caractères.`,
    ],
    explain:
      'Un mot fréquent fait un morceau ; un mot rare, un nom, une extension de fichier se découpent en plusieurs. Les coupes dessinées ici sont illustratives — un vrai tokenizer choisit les siennes, et le code ou une autre langue coûtent plus de morceaux par mot.',
    eyebrowCount: 'comment un texte est pesé',
    characters: (n: number) => `${n} caractères`,
    tokens: (n: number) => `≈ ${n} tokens`,
    ruleTitle: 'Mesuré, ou pesé.',
    ruleExplain:
      'Un chiffre sans signe est ce que l’API a compté pour une requête : la fenêtre, son pic, la courbe. Un chiffre précédé de ≈ est un texte pesé à caractères ÷ 4 — une couche, un fichier, une mémoire — parce que l’API donne un total par requête, pas le poids de chacune de ses parties. Quatre caractères par token est une bonne moyenne pour de la prose anglaise ; c’est un peu généreux pour du code et un peu court pour d’autres langues, dont le français.',
  },

  projects: {
    loading: 'des dossiers projet',
    diagram: {
      eyebrow: 'comment le dossier Claude est organisé',
      root: 'le dossier que vous avez choisi',
      folder:
        'un dossier par répertoire de travail — son chemin, chaque séparateur devenu un tiret',
      transcript: 'une transcription par session ; c’est ce que l’outil lit',
      memoryDir: 'la mémoire automatique de ce projet',
      index: 'l’index — ses 200 premières lignes ou 25 Ko sont chargés au début de chaque session',
      memoryFile: 'une mémoire par fichier, rappelée quand elle semble pertinente',
      worktree: 'un worktree git : ses propres transcriptions, mais la mémoire du dépôt d’origine',
      temporary:
        'une exécution sans interface : un répertoire jetable par appel, masqué par défaut',
    },
    title: 'Projets',
    intro:
      'Un dossier par répertoire de travail dans lequel Claude Code a tourné. Un worktree git a ses propres transcriptions mais lit la mémoire du dépôt dont il vient — ouvrez-le pour voir lequel.',
    count: (shown: number, total: number) => `${shown} dossiers projet sur ${total}`,
    filterPlaceholder: 'Filtrer par nom ou chemin',
    filterAria: 'Filtrer les projets par nom ou chemin',
    includeTemporary: (n: number) => `inclure les ${n} temporaires`,
    columns: {
      project: 'Projet',
      sessions: 'Sessions',
      memory: 'Mémoire',
      transcripts: 'Transcriptions',
      lastActive: 'Dernière activité',
      start: 'Au départ',
    },
    startHint:
      'Ce que sa session la plus récente contenait à son premier envoi, mesuré par l’API : toute la pile de départ et le premier message.',
    organised: 'Comment le dossier Claude est organisé',
    chips: { all: 'Tous', memory: 'Avec mémoire', look: 'À regarder' },
    chipsAria: 'Quels projets afficher',
    worktrees: (n: number) => (n === 1 ? '1 worktree' : `${n} worktrees`),
    worktreesHold: (sessions: number) => (sessions === 1 ? '1 session' : `${sessions} sessions`),
    look: {
      title: 'à regarder d’abord',
      loading: 'Recherche de ce qui ne tient pas…',
      none: 'Rien à signaler : aucun dossier à ranger, et chaque mémoire tient debout.',
      tidy: (n: number) => (n === 1 ? '1 dossier à ranger' : `${n} dossiers à ranger`),
      tidyHint: 'worktrees supprimés, dossiers vides, copies d’une mémoire',
      openCleanup: 'Ouvrir le ménage',
      problems: (n: number) =>
        n === 1 ? '1 incohérence dans sa mémoire' : `${n} incohérences dans sa mémoire`,
      cut: (lines: number) => `MEMORY.md est coupé : 200 lignes chargées sur ${lines}`,
      near: (lines: number) => `MEMORY.md à ${lines} lignes sur 200`,
      more: (n: number) => (n === 1 ? 'et 1 autre projet' : `et ${n} autres projets`),
    },
    palette: {
      open: 'Aller à un projet',
      placeholder: 'Aller à un projet…',
      none: 'Aucun projet de ce nom.',
      hint: '↑ ↓ pour choisir, Entrée pour ouvrir',
    },
    temporary: 'temporaire',
    pause: 'Pause',
    resume: 'Reprendre',
    pauseHint:
      'Mettre en pause les mises à jour : les changements sur le disque sont comptés, mais la page reste telle quelle',
    resumeHint: (n: number) =>
      `Reprendre les mises à jour${n > 0 ? ` et intégrer ${n} dossier${n > 1 ? 's' : ''} modifié${n > 1 ? 's' : ''}` : ''}`,
    memoryOnly: 'mémoire seule',
    inferredPath:
      'Aucune session ne donne ce chemin : il a été retrouvé sur le disque à partir du nom du dossier.',
    worktreeGone: 'worktree supprimé',
    folderGone: 'dossier supprimé',
    update: 'Mettre à jour',
    upToDate: 'À jour',
    upToDateHint: 'Rien n’a changé sur le disque depuis la lecture.',
    watchOff: 'Ne suit pas ce dossier',
    watchOffHint:
      'Ce dossier ne peut pas être surveillé, donc un changement sur le disque passe inaperçu. Rechargez la page pour le relire.',
    updateHint: (n: number) =>
      `${n === 1 ? '1 dossier projet a changé' : `${n} dossiers projet ont changé`} sur le disque. Le tableau ${n === 1 ? 'le' : 'les'} prend en compte au bout de la barre, ou tout de suite si vous cliquez.`,
    nothingMatches: (query: string | null) =>
      query ? `Rien ne correspond à « ${query} ».` : 'Rien ne correspond.',
    hiddenNote: (n: number) =>
      `${n} dossiers situés dans le répertoire temporaire du système sont masqués. Ils viennent d’outils qui pilotent le CLI sans interface — chaque exécution reçoit un répertoire jetable, donc un dossier projet reste derrière à chaque appel.`,
  },

  remove: {
    button: 'Supprimer ce dossier',
    title: 'Supprimer ce dossier projet',
    intro:
      'Cette page n’écrit rien et ne supprime rien. Voici un prompt : collez-le dans Claude Code, il vérifiera le dossier puis le supprimera — vous voyez le contenu avant que quoi que ce soit ne parte.',
    what: 'ce qu’est ce dossier',
    whatText:
      'Un dossier projet ne contient que ce que Claude Code a enregistré de son passage dans un répertoire : les transcriptions, et la mémoire automatique écrite pour ce projet. Ce n’est pas le dépôt. Le supprimer laisse le répertoire de travail et ses CLAUDE.md exactement en place, et Claude Code recrée un dossier neuf la prochaine fois qu’il y tourne.',
    goes: 'ce qui partirait',
    transcripts: (n: number, size: string) =>
      n === 1 ? `1 transcription, ${size}.` : `${n} transcriptions, ${size}.`,
    noTranscripts: 'Aucune transcription. Rien n’a jamais été enregistré ici.',
    memoryWarning: (n: number) =>
      `${n} fichiers de mémoire, plus l’index. La mémoire automatique s’écrit un fait à la fois sur des semaines et n’existe nulle part ailleurs : lisez-la avant d’accepter.`,
    memoryNone:
      'Aucun fichier de mémoire qui lui appartienne, donc rien de ce qui est rappelé dans une session n’est en jeu.',
    memoryElsewhere: (root: string) =>
      `La mémoire que lisent ces sessions se trouve dans ${root}, qui appartient à un autre projet et n’est pas touchée.`,
    cwdGone:
      'Le répertoire dans lequel ces sessions ont tourné n’est plus sur le disque : ce dossier garde donc la trace d’un travail sur quelque chose qui a déjà disparu.',
    cwdHere: (cwd: string) =>
      `Le répertoire dans lequel ces sessions ont tourné, ${cwd}, reste intact.`,
    promptLabel: 'le prompt',
    copy: 'Copier le prompt',
    copied: 'Copié',
    steps: 'Ouvrez un terminal, lancez Claude Code, collez le prompt :',
    prompt: (p: DeleteContext) => {
      const lines = [
        'Supprime ce dossier projet de Claude Code :',
        p.folder,
        '',
        'Commence par lister ce qu’il contient et montre-le-moi, parce que le seul vrai risque ici est de supprimer le mauvais dossier. Il devrait contenir :',
        p.sessions === 0
          ? '- aucune transcription'
          : p.sessions === 1
            ? `- 1 transcription (.jsonl), ${p.size} au total`
            : `- ${p.sessions} transcriptions (.jsonl), ${p.size} au total`,
        p.memoryFiles > 0
          ? `- un dossier memory/ avec ${p.memoryFiles} fichiers de mémoire et un index`
          : '- un dossier memory/ sans aucun fichier de mémoire, ou pas de dossier memory/ du tout',
        '- éventuellement un sous-dossier par session, contenant des transcriptions de sous-agents, des résultats d’outils écrits sur le disque, des exécutions de workflow ou des artefacts publiés',
        '',
        p.sessions === 0 && p.memoryFiles === 0
          ? 'Le dossier est vide : sa suppression ne détruit la trace d’aucune session. C’est le dossier résiduel lui-même, et rien de plus.'
          : 'Ce que la suppression détruit sans retour : la trace de ce qui a été dit dans ces sessions, et de quels CLAUDE.md et quelles couches de contexte y ont été chargés.',
      ]
      if (p.memoryFiles > 0)
        lines.push(
          `Elle détruit aussi ${p.memoryFiles} fichiers de mémoire automatique. Ils ont été écrits un fait à la fois et n’existent nulle part ailleurs : lis-les-moi d’abord et arrête-toi, que je décide si j’en garde.`,
        )
      if (p.memoryElsewhere)
        lines.push(
          `Elle ne touche pas la mémoire que ces sessions lisent réellement, qui est dans ${p.memoryElsewhere} et appartient à un autre projet.`,
        )
      lines.push(
        '',
        p.cwd && p.cwdExists
          ? `Ce qu’elle ne doit pas toucher : ${p.cwd}. C’est le répertoire de travail lui-même, avec ses propres CLAUDE.md. Ne t’en approche pas.`
          : p.cwd
            ? `Le répertoire de travail qu’il a enregistré, ${p.cwd}, n’est plus sur le disque : rien en dehors du dossier ci-dessus n’est concerné.`
            : 'Aucune transcription ici n’enregistre de répertoire de travail : rien en dehors du dossier ci-dessus n’est concerné.',
        '',
        'Ne le supprime que si le contenu correspond à ce que je viens de décrire. S’il contient autre chose, arrête-toi et dis-le-moi. Quand c’est fait, dis ce qui a été supprimé.',
      )
      return lines.join('\n')
    },
  },
  extras: {
    loading: 'du reste du dossier projet',
    how: 'ce qu’il y a d’autre dans ce dossier',
    howText:
      'L’onglet Sessions liste les transcriptions et l’onglet Mémoire les mémoires. Voici tout ce que ces deux-là laissent de côté : une session qui a lancé des sous-agents garde leurs transcriptions dans un sous-dossier à elle, un résultat d’outil trop volumineux pour tenir dans la conversation est écrit dans un fichier à côté, et les exécutions de workflow, les artefacts publiés, les sorties de hooks et les marqueurs de l’app bureau atterrissent ici aussi.',
    subagentNote:
      'Un sous-agent tourne dans sa propre fenêtre de contexte, et seule sa réponse finale revient à la session qui l’a lancé : rien de ce qu’il a lu n’est donc compté dans les chiffres de cette session. Sa transcription est le seul endroit où ce travail est enregistré.',
    total: (files: number, size: string) => `${files} fichiers, ${size} au total.`,
    empty: 'Rien d’autre dans ce dossier.',
    emptyHint:
      'Seulement les transcriptions et le dossier de mémoire, tous deux listés dans les autres onglets. Aucun sous-agent n’a tourné ici, et aucun résultat d’outil n’a été assez gros pour être écrit sur le disque.',
    kinds: {
      subagent: 'Transcriptions de sous-agents',
      'tool-result': 'Résultats d’outils débordés',
      workflow: 'Exécutions de workflow',
      artifact: 'Artefacts publiés',
      hook: 'Sorties de hooks',
      index: 'Index des sessions',
      released: 'Marqueurs de l’app bureau',
      other: 'Tout le reste',
    },
    hints: {
      subagent: 'un par agent lancé, avec le type sous lequel il a tourné et sa mission',
      'tool-result': 'écrit sur le disque au lieu d’entrer dans la conversation, qui y renvoie',
      workflow: 'le script d’une exécution de workflow et ce que chacun de ses agents a renvoyé',
      artifact: 'une page publiée depuis une session, gardée à côté de sa transcription',
      hook: 'du contexte ajouté par un hook, enregistré à côté du tour concerné',
      index: 'une liste des sessions de ce dossier, écrite par le client',
      released: 'une note disant que l’app bureau a relâché une session, et pourquoi',
      other: 'rien que cette page reconnaisse — à regarder',
    },
    truncated:
      'Le parcours s’est arrêté à son plafond de fichiers — il peut y en avoir d’autres plus bas.',
  },
  project: {
    loading: 'du projet',
    sessionsRecorded: 'sessions enregistrées',
    memoryFiles: 'fichiers de mémoire',
    linesInIndex: 'lignes dans MEMORY.md',
    thingToFix: 'chose à corriger',
    thingsToFix: 'choses à corriger',
    tabs: {
      instructions: 'Instructions',
      memory: 'Mémoire',
      tools: 'Skills et agents',
      sessions: 'Sessions',
      files: 'Autres fichiers',
    },
    sessionsHow: 'ce qu’est une session',
    sessionsWhat:
      'Une exécution de Claude Code dans ce répertoire, enregistrée dans un seul fichier nommé par son identifiant. Il contient tout ce qui a été dit et tout ce qui a été injecté : les couches du prompt, les fichiers lus, les résultats d’outils. Ouvrez-en une pour voir ces couches pesées.',
    sessionsSpan:
      'Une session n’est pas une journée de travail. La reprendre écrit à la suite du même fichier, donc elle peut s’étaler sur plusieurs jours, passer d’une branche git à une autre et traverser une mise à jour du CLI en chemin. La branche ci-dessous est celle de son début ; la fenêtre est celle que l’API a mesurée à sa dernière requête.',
    columns: {
      session: 'Session',
      window: 'Fenêtre, mesurée',
      compacted: 'Compactée',
      model: 'Modèle',
      size: 'Taille',
      lastActive: 'Dernière activité',
    },
    peak: (tokens: string) => `pic ${tokens}`,
  },

  cleanup: {
    title: 'Ménage',
    intro:
      'Ce qui, dans ce dossier Claude, ne sert probablement plus. Chaque point est une suggestion : décochez ce que vous gardez, puis collez le prompt dans Claude Code. Cette page ne déplace et ne supprime rien elle-même.',
    loading: 'Recherche de ce qui traîne…',
    none: 'Aucun dossier à ranger : chacun a un répertoire, une session ou une mémoire qui sert.',
    entry: 'Ménage',
    memoryTitle: 'Mémoire à réparer',
    memoryText:
      'Des mémoires que Claude ne retrouve pas ou mal : liens cassés, fichiers absents de l’index, index trop long, frontmatter mal formé. Ouvrez l’onglet Mémoire du projet pour le détail, la correction et l’audit des contradictions.',
    memoryKinds: {
      'broken-link': 'liens cassés',
      orphan: 'hors de l’index',
      'dead-index': 'lignes d’index sans fichier',
      'index-cut': 'index trop long',
      'no-frontmatter': 'sans frontmatter',
      'no-name': 'sans name:',
      'name-not-slug': 'name: qui n’est pas un slug',
      'name-off-filename': 'name: différent du nom de fichier',
      'no-description': 'sans description:',
      'type-at-root': 'type: mal placé',
      'no-type': 'sans type',
      'unknown-type': 'type inconnu',
    },
    memoryOpen: 'voir et corriger',
    memoryIssues: (n: number) => `${n} problème${n > 1 ? 's' : ''}`,
    kinds: {
      empty: {
        title: 'Dossiers vides',
        text: 'Ni session ni mémoire : rien ne s’y perd.',
      },
      'worktree-gone': {
        title: 'Worktrees supprimés',
        text: 'Le worktree n’existe plus ; il ne reste que ses transcriptions. Sa mémoire est dans le dépôt principal et n’est pas touchée.',
      },
      'folder-gone': {
        title: 'Répertoires disparus',
        text: 'Le répertoire de ces sessions n’existe plus, et aucun autre projet ne semble en être la suite.',
      },
      moved: {
        title: 'Mémoire à migrer',
        text: 'Le répertoire n’existe plus, mais un projet du même nom existe ailleurs : sa mémoire y a sa place.',
      },
      'duplicate-memory': {
        title: 'Mémoires en double',
        text: 'Ce dossier tient surtout des copies des mémoires d’un autre, plus récent.',
      },
      'stale-worktree': {
        title: 'Worktrees inactifs',
        text: 'Toujours sur le disque, inactifs depuis plus de deux semaines, et git dit que rien ne serait perdu.',
      },
    },
    to: 'vers',
    shared: (names: string[]) => `en commun : ${names.join(', ')}`,
    selected: (n: number) =>
      n === 0 ? 'Rien de coché' : n === 1 ? '1 point coché' : `${n} points cochés`,
    promptLabel: 'le prompt',
    copy: 'Copier le prompt',
    copied: 'Copié',
    steps: 'Ouvrez un terminal, lancez Claude Code, collez le prompt :',
    prompt: (home: string, findings: CleanupFinding[], day: string) => {
      const folder = (slug: string) => `${home}/projects/${slug}`
      const trash = `~/.Trash/claude-cleanup-${day}/`
      const line = (one: CleanupFinding) => {
        switch (one.kind) {
          case 'empty':
            return `- ${folder(one.slug)} : dossier sans session ni mémoire. Mets-le à la corbeille.`
          case 'worktree-gone':
            return `- ${folder(one.slug)} : transcriptions du worktree ${one.cwd ?? ''}, qui n’existe plus. Sa mémoire est dans le dépôt principal. Mets le dossier à la corbeille.`
          case 'folder-gone':
            return `- ${folder(one.slug)} : le répertoire ${one.cwd ?? '(inconnu)'} n’existe plus.${one.memoryFiles > 0 ? ` Il garde ${one.memoryFiles} mémoire(s) : lis-les et dis-moi si l’une mérite d’être gardée avant de le déplacer.` : ''} Mets-le à la corbeille.`
          case 'moved':
            return `- ${folder(one.slug)} : le répertoire ${one.cwd ?? '(inconnu)'} n’existe plus ; le même dépôt semble être ${one.target?.cwd ?? ''} (${folder(one.target?.slug ?? '')}). Migre ses ${one.memoryFiles} mémoire(s) dans ${folder(one.target?.slug ?? '')}/memory/ : copie les fichiers absents, pour ceux présents des deux côtés garde le plus récent, ajoute les lignes manquantes à MEMORY.md et corrige les chemins qui citent l’ancien emplacement. Puis mets ${folder(one.slug)} à la corbeille.`
          case 'duplicate-memory':
            return `- ${folder(one.slug)}/memory : copies des mémoires de ${folder(one.target?.slug ?? '')}, plus récentes (en commun : ${one.shared.join(', ')}). Compare les fichiers communs, reporte dans l’autre ce qui manque, puis mets ${one.sessions > 0 ? 'ce dossier memory/' : `le dossier ${folder(one.slug)}, qui n’a pas de session,`} à la corbeille.`
          case 'stale-worktree':
            return `- ${one.cwd ?? ''} : worktree inactif, sans modification ni commit absent des remotes. Revérifie avec git status et git rev-list HEAD --not --remotes, supprime-le avec git worktree remove (sans --force) depuis son dépôt, puis mets ${folder(one.slug)} à la corbeille.`
        }
      }
      return [
        `Fais ce ménage dans le dossier Claude Code ${home}.`,
        '',
        `Avant chaque action, vérifie que la situation est toujours celle décrite et montre-moi ce que tu vas faire. Ne supprime rien définitivement : « mettre à la corbeille » veut dire déplacer dans ${trash}.`,
        '',
        ...findings.map(line),
        '',
        'Termine par un récapitulatif de ce qui a été fait et de ce qui a été laissé, et pourquoi.',
      ].join('\n')
    },
  },
  api: {
    title: 'Ce qui part vraiment à l’API',
    hint: (requests: number, shapes: number) =>
      `${requests} requête${requests > 1 ? 's' : ''}, ${shapes} forme${shapes > 1 ? 's' : ''} différente${shapes > 1 ? 's' : ''} (prompt système + outils). Ci-dessous, la forme de la dernière requête, telle qu’envoyée.`,
    last: 'Dernière requête',
    effort: (value: string) => `effort ${value}`,
    maxTokens: (n: number) => `${n.toLocaleString('fr')} tokens max`,
    block: (n: number) => `bloc système ${n}`,
    tools: (n: number) => `${n} outil${n > 1 ? 's' : ''}`,
    total: (system: string, tools: string) =>
      `Prompt système ≈${system}, définitions d’outils ≈${tools}.`,
    noShape: 'La forme de la dernière requête n’a pas été enregistrée.',
  },
  claude: {
    open: 'Ouvrir dans Claude Code',
    opened: 'Ouvert',
    tooLong: 'Trop long pour un lien : copiez le prompt.',
    failed: (reason: string) => `L’app Claude ne s’est pas ouverte (${reason}).`,
    hint: 'Le bouton ouvre une session dans l’onglet Code de l’app Claude, avec le prompt prêt à envoyer. L’app demande de confirmer le dossier, et rien ne part avant que vous l’envoyiez.',
  },
  promote: {
    title: 'Promouvoir vers le projet',
    button: 'Promouvoir',
    text: 'La mémoire est locale à cet ordinateur, plafonnée et invisible en revue. Une décision qui vaut pour tout le projet a sa place dans le dépôt, versionnée et partagée : le CLAUDE.md, une règle .claude/rules, ou la doc. Ce prompt demande à Claude de classer chaque mémoire et de proposer les déplacements, sans rien modifier avant votre accord. Ne restent en mémoire que les préférences personnelles et les cas isolés, qui finissent par se périmer.',
    label: 'prompt de promotion',
    readOnly:
      'Mode lecture seule : tu ne peux rien modifier. Rends seulement le classement et les modifications proposées.',
    prompt: (root: string, files: number, cwd: string | null) =>
      [
        `Trie la mémoire automatique de ce projet : ${root} (MEMORY.md et les ${files} fichiers .md à côté).`,
        cwd
          ? `Le dépôt est ${cwd}.`
          : 'Le dépôt n’est plus sur le disque : propose quand même, sans pouvoir vérifier.',
        '',
        'Principe : la mémoire est locale à cet ordinateur, plafonnée et invisible en revue. Ce qui vaut pour le projet sur la durée doit vivre dans le dépôt, versionné et partagé avec l’équipe. En mémoire ne restent que les préférences personnelles et les cas isolés.',
        '',
        'Lis chaque mémoire en entier, puis le CLAUDE.md du dépôt, ses règles .claude/rules/ et sa doc existante. Classe chaque mémoire dans un de ces groupes :',
        '1. Règle durable du projet : une convention, une contrainte ou une décision d’architecture que toute personne travaillant sur le dépôt doit suivre. À déplacer dans le CLAUDE.md, ou dans .claude/rules/<sujet>.md avec un `paths:` si elle ne concerne qu’une partie du code.',
        '2. Savoir utile sur le projet : comment marche un système, une procédure, un piège connu. À mettre dans la doc du dépôt (un fichier existant de préférence), avec au besoin une ligne du CLAUDE.md qui y renvoie.',
        '3. À garder en mémoire : une préférence personnelle, ou un cas isolé (un ticket, une PR, un incident). Pour les cas isolés, signale ceux qui sont terminés ou périmés, à retirer.',
        '',
        'Règles :',
        '- Vérifie dans le code et avec git qu’une règle est toujours vraie avant de la promouvoir ; une mémoire démentie par le code va au groupe 3 comme périmée.',
        '- Ne promeus rien de personnel ni de sensible : noms de personnes, avis sur des collègues, identifiants, URL internes privées. Le dépôt est partagé.',
        '- Le CLAUDE.md est chargé à chaque session : garde-le court, fusionne avec ce qui y est déjà, ne duplique pas. Préfère une règle ciblée ou la doc pour ce qui est long.',
        '- Réécris le texte promu pour un lecteur qui n’a pas le contexte : la règle, puis la raison en une phrase, sans « Vincent a dit » ni date de conversation.',
        '',
        'Rends d’abord un tableau : fichier, groupe, destination proposée, raison en une ligne. Puis, pour chaque destination, le texte exact à ajouter ou le diff. Puis la liste des mémoires à retirer et les lignes de MEMORY.md à supprimer.',
        '',
        'Ne modifie rien avant que je valide. Ensuite, applique seulement ce que j’ai validé, déplace les mémoires retirées dans ~/.Trash au lieu de les supprimer, et garde MEMORY.md à jour.',
      ].join('\n'),
  },
  audit: {
    title: 'Audit des contradictions',
    button: 'Auditer',
    text: 'Les vérifications automatiques de cette page portent sur la forme : liens, index, frontmatter. Elles ne voient pas deux mémoires qui se contredisent, ni un fait que le code a démenti depuis. Ça, seul Claude peut le lire : ce prompt lui demande de tout relire, de vérifier contre le dépôt, puis de proposer des corrections sans rien modifier avant votre accord.',
    readOnly:
      'Mode lecture seule : tu ne peux rien modifier. Rends seulement le rapport, avec les corrections proposées.',
    label: 'prompt d’audit',
    prompt: (root: string, files: number, cwd: string | null) =>
      [
        `Audite la mémoire automatique de ce projet : ${root} (MEMORY.md et les ${files} fichiers .md à côté).`,
        '',
        'Lis-les tous en entier, puis cherche :',
        '1. Les contradictions : deux mémoires qui disent le contraire, ou une consigne qui en remplace une autre sans le dire.',
        cwd
          ? `2. Les faits périmés : ce qu’une mémoire affirme sur le code, les fichiers, les branches, les outils ou les personnes et que le dépôt ${cwd} dément aujourd’hui. Vérifie dans le code et avec git avant de conclure.`
          : '2. Les faits périmés : ce qu’une mémoire affirme et qui n’est visiblement plus vrai. Dis ce qui permettrait de le vérifier.',
        '3. Les doublons : plusieurs mémoires qui disent la même chose, à fusionner.',
        '4. Les mémoires devenues inutiles : un travail terminé, une consigne trop vague pour guider quoi que ce soit.',
        '',
        'Pour chaque point, cite les fichiers concernés avec une courte citation, dis ce qui est vrai aujourd’hui quand tu peux le vérifier, et propose une correction précise : réécrire, fusionner ou retirer.',
        '',
        'Ne modifie rien avant que je valide. Ensuite, applique seulement ce que j’ai validé, déplace les fichiers retirés dans ~/.Trash au lieu de les supprimer, et garde MEMORY.md à jour.',
      ].join('\n'),
  },
  inventory: {
    loading: 'Inventaire des skills et des agents…',
    intro: (n: number, total: string) =>
      `${n} élément${n > 1 ? 's' : ''} qu’une session dans ce répertoire peut se voir proposer. Leurs descriptions sont dans le contexte dès le départ, ≈${total} en tout ; le reste n’est lu qu’à l’usage.`,
    noAgentMemory: 'Aucune mémoire de sous-agent sur le disque.',
    kinds: {
      skill: 'Skills',
      agent: 'Sous-agents',
      command: 'Commandes',
      style: 'Styles de sortie',
      'agent-memory': 'Mémoire des sous-agents',
    },
    scopes: { user: 'utilisateur', project: 'dépôt', plugin: 'plugin' },
  },
  memory: {
    origin: {
      written: (when: string | null) => (when ? `Écrite (${when}) par` : 'Écrite par'),
      gone: (id: string) => `la session ${id}, qui n’est plus sur le disque`,
      from: 'depuis',
    },
    issues: {
      'broken-link': 'pointe vers une mémoire qui n’existe pas',
      orphan: 'absent de MEMORY.md — rappelé seulement par chance',
      'dead-index': 'listé dans MEMORY.md mais absent du disque',
      'no-frontmatter': 'aucun frontmatter — ni nom, ni description, ni type',
      'no-name': 'pas de name: — aucun [[lien]] ne peut l’atteindre',
      'name-not-slug': 'son name: est une phrase, pas un slug',
      'name-off-filename': 'son name: et son nom de fichier divergent',
      'no-description': 'pas de description: — rien pour juger sa pertinence au rappel',
      'type-at-root': 'type: à la racine du frontmatter au lieu d’être sous metadata:',
      'no-type': 'pas de type sous metadata:',
      'unknown-type': 'type inconnu — attendu : user, feedback, project ou reference',
      'index-cut':
        'trop long — seules les 200 premières lignes ou 25 Ko sont chargées ; lignes chargées :',
    },
    details: { 'no line in MEMORY.md': 'aucune ligne dans MEMORY.md' },
    noFolder: 'Aucun dossier de mémoire pour ce projet.',
    noFolderHint:
      'Rien n’a encore été écrit, ou les sessions d’ici chargent la mémoire d’un autre projet sans qu’aucune ne dise lequel.',
    folder: 'dossier de mémoire',
    summary: (files: number, tokens: number) => `${files} fichiers, ≈${tokens} tokens au total`,
    indexCost: (tokens: number, lines: number, each: number) =>
      `MEMORY.md pèse ≈${tokens} de ces tokens, chargés à chaque session : ${lines} entrées, environ ${each} tokens chacune.`,
    indexGauge: (lines: number, kb: string) =>
      `Plafond de chargement : ${lines}/200 lignes, ${kb}/25 Ko — le premier atteint l’emporte.`,
    indexCut: (loaded: number, total: number) =>
      `Coupé : une session reçoit les ${loaded} premières lignes sur ${total}. La suite est ci-dessous, jamais chargée.`,
    indexCutPart: (lines: number) => `non chargé — ${lines} lignes au-delà du plafond`,
    sharedBefore: 'Partagée : ces sessions lisent la mémoire appartenant à ',
    sharedAfter: ', et non un dossier à elles.',
    indexExplain:
      'MEMORY.md est chargé au début de chaque session, jusqu’à ses 200 premières lignes ou 25 Ko — sa taille est un coût fixe à chaque fois, et ce qui dépasse n’est jamais vu. Les fichiers individuels ne sont chargés que lorsqu’ils semblent pertinents.',
    chips: { all: 'Toutes', fix: 'À corriger', untyped: 'sans type' },
    chipsAria: 'Quelles mémoires afficher',
    indexBadge: 'index',
    indexAbout: (entries: number) =>
      `${entries} ${entries === 1 ? 'entrée' : 'entrées'}, chargé au début de chaque session`,
    nothing: 'Aucune mémoire de ce type.',
  },

  instructions: {
    loading: 'des fichiers d’instructions sur le disque',
    kinds: {
      user: 'vous, partout',
      'user-rule': 'votre règle',
      managed: 'organisation',
      ancestor: 'dossier parent',
      project: 'ce dépôt',
      local: 'vous, ce dépôt',
      agents: 'AGENTS.md',
      rule: 'règle',
      nested: 'sous-dossier',
      import: '@import',
      'memory-index': 'mémoire auto',
    },
    statuses: {
      start: 'chargé au départ',
      'on-demand': 'chargé à la demande',
      empty: 'vide',
      absent: 'absent du disque',
      skipped: 'écarté',
    },
    tok: 'tok',
    seenIn: (seen: number, recorded: number) => `vu dans ${seen}/${recorded}`,
    neverSeen: 'jamais vu',
    howToRead: 'comment lire ceci',
    howToReadText:
      'Les pages de session montrent ce qui a réellement été injecté, relu depuis la transcription. Voici l’autre moitié : tout ce qui, sur le disque, peut être injecté ici, et si une session l’a effectivement porté. Un fichier qui existe mais n’est jamais vu est un problème différent d’un fichier manquant.',
    recorded: (recorded: number, sessions: number) =>
      `${recorded} des ${sessions} transcriptions de ce projet ont enregistré une pile d’instructions — une courte exécution SDK, ou une session d’un CLI trop ancien pour les écrire, n’en porte aucune. Les compteurs de droite sont rapportés à ces ${recorded}.`,
    cwdGone:
      'Le répertoire de travail a disparu du disque, seuls les fichiers globaux de la machine ont pu être vérifiés.',
    loadedEvery: 'chargé avec chaque session',
    nestedEyebrow: (found: number, loaded: number) =>
      `chargés à la demande — ${found} trouvés, ${loaded} déjà chargés`,
    nestedSummary:
      'Les CLAUDE.md et AGENTS.md de sous-dossiers, et les règles avec paths: — chacun chargé la première fois que Claude touche un fichier qu’il couvre, jamais tous d’un coup.',
    skippedEyebrow: 'sur le disque, mais écartés',
    agentsMode: (mode: string) =>
      `Réglage « Project instructions » : ${mode}. ${
        mode === 'claude-md-or-agents-md'
          ? 'AGENTS.md n’est lu que là où aucun CLAUDE.md n’est à portée.'
          : mode === 'claude-md-and-agents-md'
            ? 'AGENTS.md est lu en plus de CLAUDE.md.'
            : mode === 'claude-md'
              ? 'AGENTS.md n’est jamais lu.'
              : 'Seuls les fichiers de votre organisation sont chargés.'
      }`,
    nestedTotal: (tokens: number) => `≈${tokens} tok au total`,
    truncated:
      'Le parcours s’est arrêté à son plafond de fichiers — il peut y en avoir d’autres plus bas.',
    labels: {
      'managed settings': 'réglages gérés',
      'managed CLAUDE.md': 'CLAUDE.md géré',
      'auto-memory index (MEMORY.md)': 'index de la mémoire auto (MEMORY.md)',
    },
    notes: {
      'exists but is empty, so nothing is injected from it':
        'existe mais est vide, donc rien n’en est injecté',
      'your own instructions for every project would go here':
        'vos instructions pour tous les projets iraient ici',
      'pushed by your organisation — read it to see what it enforces':
        'poussé par votre organisation — lisez-le pour voir ce qu’il impose',
      'nothing pushed by an organisation on this machine':
        'rien de poussé par une organisation sur cette machine',
      'your organisation’s instructions, loaded first and never excludable':
        'les instructions de votre organisation, chargées en premier et impossibles à exclure',
      'your organisation’s instructions, set in its pushed settings':
        'les instructions de votre organisation, posées dans ses réglages poussés',
      'kept out: the "Project instructions" setting loads managed files only':
        'écarté : le réglage « Project instructions » ne charge que les fichiers gérés',
      'kept out by claudeMdExcludes': 'écarté par claudeMdExcludes',
      'over 40,000 characters: on a 200K window Claude is only given its start':
        'plus de 40 000 caractères : sur une fenêtre de 200K, Claude n’en reçoit que le début',
      'loaded when Claude reads or edits a file matching its paths':
        'chargée quand Claude lit ou modifie un fichier qui correspond à ses paths',
      'your rule, for every project': 'votre règle, pour tous les projets',
      'a rule of this repository, loaded with every session':
        'une règle de ce dépôt, chargée avec chaque session',
      'its first 200 lines or 25 KB load on every session; the memories themselves as needed':
        'ses 200 premières lignes ou 25 Ko sont chargés à chaque session ; les mémoires elles-mêmes au besoin',
      'read alongside CLAUDE.md, as the "Project instructions" setting asks':
        'lu en plus de CLAUDE.md, comme le demande le réglage « Project instructions »',
      'read because no CLAUDE.md is in reach': 'lu parce qu’aucun CLAUDE.md n’est à portée',
      'not read: a CLAUDE.md is in reach, and AGENTS.md only stands in for a missing one':
        'non lu : un CLAUDE.md est à portée, et AGENTS.md ne remplace qu’un CLAUDE.md absent',
      'not read: the "Project instructions" setting leaves AGENTS.md out':
        'non lu : le réglage « Project instructions » laisse AGENTS.md de côté',
      'from a folder above this project': 'd’un dossier au-dessus de ce projet',
      'the repository’s own instructions': 'les instructions propres au dépôt',
      'yours, not committed': 'les vôtres, non commitées',
      'not read: a CLAUDE.md sits beside it': 'non lu : un CLAUDE.md se trouve à côté',
      'pulled in by an @import': 'chargé via un @import',
      'pulled in by an @import, inside an import': 'chargé via un @import, lui-même importé',
    },
  },

  fix: {
    button: 'Corriger',
    title: 'Corriger la mémoire avec Claude Code',
    intro:
      'Cette page n’écrit rien. La correction est un prompt : collez-le dans Claude Code ouvert sur ce projet et il modifiera les fichiers de mémoire pour vous — vous relisez les changements comme n’importe quels autres.',
    how: 'ce que signifie chaque problème',
    kinds: {
      'broken-link':
        'Un [[lien]] nomme une mémoire qui n’existe pas sous ce slug exact — le plus souvent le même nom avec des tirets à la place des underscores. Faites-le pointer vers le bon slug existant, ou retirez-le.',
      orphan:
        'Un fichier n’a aucune ligne dans MEMORY.md, il n’est donc rappelé que par chance. Ajoutez une ligne à l’index.',
      'dead-index':
        'Une ligne de MEMORY.md pointe vers un fichier disparu. Retirez la ligne, ou faites-la pointer vers le fichier renommé.',
      'index-cut':
        'MEMORY.md dépasse son plafond de chargement — 200 lignes ou 25 Ko — et les lignes au-delà n’arrivent jamais dans une session. Resserrez les accroches ou fusionnez des entrées jusqu’à ce qu’il tienne.',
      'no-frontmatter':
        'Un fichier commence sans bloc `---` : il n’a donc ni nom pour être lié, ni description pour être rappelé, ni type. Ajoutez-en un.',
      'no-name':
        'Pas de `name:`, donc aucun [[lien]] ne peut atteindre le fichier. Ajoutez-en un, identique au nom de fichier sans son extension.',
      'name-not-slug':
        'Le `name:` est une phrase et non un slug. Un lien s’écrit `[[le-nom]]`, donc un nom avec des espaces ne peut jamais être lié ; déplacez la phrase dans `description:` si c’est sa place.',
      'name-off-filename':
        'Le `name:` et le nom de fichier divergent, en général tirets contre underscores. Le rappel se fait sur le nom exact, c’est donc ce qui casse les liens écrits d’après le nom de fichier. Tranchez pour une seule orthographe.',
      'no-description':
        'Pas de `description:`, donc rien ne décrit le fichier au moment où sa pertinence est jugée pour un rappel. Ajoutez un résumé d’une ligne.',
      'type-at-root':
        'Le `type:` est à la racine du frontmatter au lieu d’être sous `metadata:`, où il est lu comme une absence de type. Imbriquez-le.',
      'no-type': 'Pas de type sous `metadata:`. Ajoutez `metadata:` avec un `type:` en dessous.',
      'unknown-type':
        'Le type n’est pas l’un des quatre attendus. Utilisez user, feedback, project ou reference.',
    },
    steps: 'Ouvrez un terminal dans le projet, lancez Claude Code, collez le prompt :',
    promptLabel: 'le prompt',
    copy: 'Copier le prompt',
    copied: 'Copié',
    close: 'Fermer',
    prompt: (p: FixContext) => {
      const lines = [
        'Corrige la mémoire automatique de ce projet. Le dossier de mémoire est :',
        p.root,
        '',
        'Fonctionnement de ce dossier : chaque mémoire est un fichier Markdown avec un frontmatter YAML (name, description, metadata.type). Un [[lien]] dans un corps pointe vers le slug `name:` d’une autre mémoire, exactement — tirets et underscores ne sont pas interchangeables. MEMORY.md est l’index : une ligne par mémoire, de la forme `- [Titre](fichier.md) — accroche`, et rien d’autre.',
        '',
        `Une vérification a trouvé ${p.broken.length + p.orphans.length + p.dead.length + p.shape.length} problèmes, listés ci-dessous. Corrige chacun. N’invente aucun fait : n’écris jamais une nouvelle mémoire dont tu ne connais pas le contenu, et ne change pas le sens d’une mémoire existante.`,
      ]
      if (p.broken.length) {
        lines.push('', '## Liens cassés')
        for (const item of p.broken)
          lines.push(
            item.candidates.length
              ? `- Dans \`${item.file}\` : [[${item.link}]] — visait probablement \`${item.candidates.join('` ou `')}\`. Fais pointer le lien vers ce slug exact.`
              : `- Dans \`${item.file}\` : [[${item.link}]] — aucune mémoire existante n’est proche. Retire le lien, ou fais-le pointer vers le bon slug existant si tu le connais.`,
          )
      }
      if (p.orphans.length) {
        lines.push('', '## Fichiers absents de MEMORY.md')
        for (const item of p.orphans)
          lines.push(
            `- \`${item.file}\`${item.name ? ` (name : ${item.name}` : ''}${item.description ? `${item.name ? ' — ' : ' ('}${item.description}` : ''}${item.name || item.description ? ')' : ''} : ajoute une ligne à MEMORY.md, \`- [Titre](${item.file}) — accroche\`, avec un titre et une accroche tirés du fichier.`,
          )
      }
      if (p.shape.length) {
        lines.push('', '## Frontmatter mal formé')
        const say: Record<string, (one: (typeof p.shape)[number]) => string> = {
          'no-frontmatter': (one) =>
            `- \`${one.file}\` : aucun bloc \`---\`. Ajoute-en un avec \`name:\` (le nom de fichier sans son extension), une \`description:\` d’une ligne, et \`metadata:\` contenant un \`type:\`.`,
          'no-name': (one) =>
            `- \`${one.file}\` : pas de \`name:\`. Ajoute \`name: ${one.file.replace(/\.md$/, '')}\`.`,
          'name-not-slug': (one) =>
            `- \`${one.file}\` : le \`name:\` est une phrase — ${JSON.stringify(one.detail)}. Remplace-le par \`${one.file.replace(/\.md$/, '')}\`, et garde la phrase comme \`description:\` si le fichier n’en a pas.`,
          'name-off-filename': (one) =>
            `- \`${one.file}\` : \`name: ${one.detail}\` ne correspond pas au nom de fichier. Tranche pour l’orthographe du nom de fichier et mets à jour les \`[[liens]]\` qui le visent.`,
          'no-description': (one) =>
            `- \`${one.file}\` : pas de \`description:\`. Écris un résumé d’une ligne à partir de ce que dit le fichier — n’invente rien qu’il ne dise pas.`,
          'type-at-root': (one) =>
            `- \`${one.file}\` : \`type: ${one.detail}\` est à la racine du frontmatter. Déplace-le sous \`metadata:\`.`,
          'no-type': (one) =>
            `- \`${one.file}\` : pas de type. Ajoute \`metadata:\` avec un \`type:\` en dessous, choisi parmi user, feedback, project ou reference selon le contenu.`,
          'unknown-type': (one) =>
            `- \`${one.file}\` : le type ${JSON.stringify(one.detail)} n’est pas l’un de user, feedback, project ou reference. Prends le plus proche selon le contenu.`,
          'index-cut': (one) =>
            `- \`${one.file}\` : seules ${one.detail} lignes sont chargées — Claude Code lit les 200 premières lignes ou 25 Ko et laisse le reste. Raccourcis-le sous les deux plafonds : une ligne courte par mémoire, accroches resserrées, doublons fusionnés. Ne supprime aucun fichier de mémoire.`,
        }
        for (const one of p.shape)
          lines.push(say[one.kind]?.(one) ?? `- \`${one.file}\` : ${one.kind}`)
      }
      if (p.dead.length) {
        lines.push('', '## Lignes de l’index vers des fichiers disparus')
        for (const target of p.dead)
          lines.push(
            `- \`${target}\` : retire la ligne de MEMORY.md, sauf si le fichier a été renommé — alors fais pointer la ligne vers le nouveau nom.`,
          )
      }
      lines.push(
        '',
        'Quand tu as fini, liste ce qui a changé, fichier par fichier. Ne touche à rien d’autre dans le dossier.',
      )
      return lines.join('\n')
    },
  },

  session: {
    loading: 'de la session',
    statStack: 'tokens dans la pile du prompt',
    statRuntime: 'ajoutés pendant le travail',
    statLayers: 'couches distinctes',
    statMessages: 'prompts / réponses',
    lowerBound:
      'Pesé, pas mesuré : la transcription enregistre ces couches, schémas des outils compris, mais pas l’habillage que Claude Code met autour de chacune, et les comptes sont des caractères divisés par quatre. Ils servent à comparer les couches entre elles ; la mesure au-dessus dit ce que la fenêtre contenait vraiment. Une partie de la pile arrive en cours de session — un CLAUDE.md imbriqué se charge la première fois que Claude touche un fichier en dessous.',
    scope: 'Quelles couches compter',
    scopes: { current: 'En contexte maintenant', whole: 'Toute la session' },
    compacted: (count: number) =>
      `Compactée ${count === 1 ? 'une fois' : `${count} fois`} : la conversation a été remplacée par un résumé et toute la pile réinjectée. La courbe au-dessus montre chacune.`,
    memoryFrom: 'Mémoire lue depuis ',
    worktreeShared: ' — un worktree, donc ce dossier est partagé avec son dépôt d’origine.',
    sessionId: (id: string) => `session ${id}`,
    allSessions: '← toutes les sessions de ce projet',
    stackTitle: 'La pile injectée',
    badges: {
      coordinator: 'lancée par un coordinateur',
      scheduled: 'tâche planifiée',
      subagents: (count: number) => (count === 1 ? '1 sous-agent' : `${count} sous-agents`),
      subagentsHint:
        'Chacun a eu sa propre fenêtre de contexte. Seul son rapport final est revenu dans cette session : rien de ce qu’il a lu n’est dans les chiffres ici.',
      entrypoints: {
        cli: 'terminal',
        'claude-desktop': 'application de bureau',
        'claude-vscode': 'VS Code',
        headless: 'sans interface',
      },
    },
    window: {
      title: 'La fenêtre, mesurée par l’API',
      hint: 'Chaque réponse revient avec les tokens que sa requête a envoyés : l’entrée nouvelle, plus ce qui a été écrit dans le cache et ce qui en a été relu. C’est toute la fenêtre à cet instant, comptée par l’API et non pesée ici. Les sous-agents et les appels au conseiller remplissent leurs propres fenêtres et sont laissés de côté.',
      none: 'Aucune réponse de cette transcription ne porte son usage : rien ici n’est mesuré. La pile ci-dessous est pesée en caractères.',
      now: 'dans la fenêtre à la dernière requête',
      cached: (percent: number) => `dont ${percent} % relus depuis le cache`,
      peak: 'au plus plein',
      start: 'à la première requête',
      startHint: 'Toute la pile et le premier prompt, avant la moindre réponse.',
      requests: 'requêtes',
      output: 'écrits en réponse',
      compactions: (count: number) => (count === 1 ? 'compaction' : 'compactions'),
      models: 'Servie par',
      chart: (requests: number, now: string, peak: string) =>
        `La fenêtre de contexte sur ${requests} requêtes : ${now} tokens à la dernière, ${peak} au plus plein.`,
      chartHelp: 'Les flèches gauche et droite parcourent les requêtes.',
      request: (n: number) => `requête ${n}`,
      tokens: 'tokens',
      afterCompaction: 'première requête après une compaction',
      axis: (requests: number) =>
        requests === 1 ? 'une requête' : `${requests} requêtes, dans l’ordre de leur envoi`,
      compaction: 'compaction',
      table: 'Les compactions, une par une',
      cols: {
        when: 'Quand',
        trigger: 'Pourquoi',
        before: 'Dernière requête avant',
        after: 'Première après',
      },
      triggers: { auto: 'la fenêtre était pleine', manual: 'demandée à la main' },
      stopped: 'aucune depuis',
    },
    holds: {
      title: 'Ce qu’elle contient maintenant',
      hint: 'De haut en bas, dans l’ordre où le modèle la lit. Chaque partie est pesée en caractères divisés par quatre. Seul le total est mesuré : les parties se comparent entre elles et ne s’additionnent pas pour le retrouver.',
      parts: {
        stack: 'La pile injectée',
        summary: 'Résumé de compaction',
        prompts: 'Ce qui a été tapé',
        replies: 'Réponses de Claude',
        calls: 'Appels d’outils',
        results: 'Résultats d’outils',
      },
      partHints: {
        stack:
          'Prompt système, outils, instructions, mémoire : le détail couche par couche plus bas.',
        summary: 'Ce qui tient lieu de tout ce qui s’est dit avant la dernière compaction.',
        prompts: 'Les prompts, et les notices que le client envoie comme tours utilisateur.',
        replies: 'Le texte écrit par Claude, et sa réflexion quand la transcription la garde.',
        calls:
          'Ce que Claude a envoyé à ses outils : une commande, un fichier à écrire, une recherche.',
        results:
          'Ce que les outils ont renvoyé. Sur une longue session, l’essentiel de la fenêtre.',
      },
      stackMeasured: (tokens: string) =>
        `Pour l’échelle : l’API a mesuré ${tokens} à la première requête, quand la fenêtre contenait cette pile et le premier prompt.`,
      compactedSince:
        'Compactée depuis la dernière requête : rien n’a encore mesuré cette fenêtre.',
      unweighed: 'Non pesé',
      unweighedHint: (sealed: number, images: number) =>
        [
          'Ce que la mesure contient au-delà des parties ci-dessus :',
          sealed > 0
            ? ` ${sealed} ${sealed === 1 ? 'bloc de réflexion que la transcription garde scellé' : 'blocs de réflexion que la transcription garde scellés'},`
            : '',
          images > 0 ? ` ${images} ${images === 1 ? 'image' : 'images'},` : '',
          ' et l’écart de la pesée elle-même : des caractères divisés par quatre sous-estiment les schémas d’outils et tout ce qui n’est pas de l’anglais courant.',
        ].join(''),
      measured: (tokens: string) => `${tokens} tokens mesurés à la dernière requête`,
      times: (count: number) => `×${count}`,
      heaviest: 'Les résultats d’outils les plus lourds',
      heaviestHint:
        'Encore dans la fenêtre, et relus à chaque requête jusqu’à ce qu’une compaction les retire.',
      byTool: 'Par outil',
      single: 'Un par un',
    },
    search: {
      label: 'Chercher dans le texte chargé',
      placeholder: 'Chercher dans le texte chargé…',
      found: (blocks: number, layers: number) =>
        `${blocks} ${blocks === 1 ? 'bloc' : 'blocs'} dans ${layers} ${layers === 1 ? 'couche' : 'couches'}`,
      none: 'Rien de ce que cette session a chargé ne contient cela.',
      hits: (count: number) => `×${count}`,
      clear: 'Effacer',
    },
    blocksIn: (count: number) => (count === 1 ? '1 outil' : `${count} outils`),
    diff: {
      title: 'Comparée à la session précédente',
      hint: 'La pile injectée seulement : ce que le travail a chargé diffère entre deux sessions quelles qu’elles soient.',
      loading: 'Lecture de la session précédente…',
      same: 'La même pile injectée que la session précédente de ce projet.',
      first: 'C’est la plus ancienne session de ce projet : rien à quoi la comparer.',
      previous: 'la session précédente',
      added: 'ajouté',
      removed: 'retiré',
      resized: 'modifié',
      total: (delta: string) => `${delta} tokens sur la pile`,
    },
    layers: {
      prompt_snapshot: 'System prompt',
      output_style_instructions: 'Style de sortie',
      instructions: 'CLAUDE.md et index mémoire',
      project_context: 'Projet',
      nested_memory: 'CLAUDE.md imbriqué',
      hook_additional_context: 'Contexte injecté par hook',
      tool_schemas: 'Schémas des outils',
      mcp_tool_schemas: 'Schémas des outils MCP',
      deferred_tools_delta: 'Noms des outils différés',
      deferred_tools_record: 'Outils chargés à la demande',
      skill_listing: 'Skills',
      mcp_instructions_delta: 'Instructions des serveurs MCP',
      agent_listing_delta: 'Sous-agents',
      command_permissions: 'Permissions de commandes',
      advisor_tool: 'Outil advisor',
      session_context: 'Contexte de session',
      environment: 'Environnement',
      model: 'Modèle',
      output_style: 'Rappel du style de sortie',
      auto_mode: 'Mode auto',
      language: 'Langue',
      date: 'Date',
      total_tokens_reminder: 'Rappel du budget de tokens',
      budget_usd: 'Budget de dépense',
      silent_turn_reminder: 'Rappel de tour silencieux',
      batching_reminder_sent: 'Rappel de regroupement',
      remote_session_change: 'Attribution des commits et PR',
      credential_org: 'Organisation',
      thinking_stripped: 'Réflexion retirée',
      critical_system_reminder: 'Rappel critique',
      file: 'Fichiers lus',
      edited_text_file: 'Fichiers modifiés',
      directory: 'Listes de dossiers',
      read_truncation_notice: 'Lectures tronquées',
      invoked_skills: 'Skills invoqués',
      todo_reminder: 'Rappel de todo',
      task_reminder: 'Rappel de tâche',
      task_status: 'État des tâches de fond',
      queued_command: 'Prompts en attente',
      compact_file_reference: 'Résultats d’outils compactés',
      plan_mode: 'Mode plan',
      plan_mode_exit: 'Sortie du mode plan',
      plan_file_reference: 'Fichier de plan',
      compact_summary: 'Résumé de compaction',
    },
  },
}
