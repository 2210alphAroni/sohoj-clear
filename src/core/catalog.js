'use strict';
/**
 * Curated one-click install catalog for MintKeeper (Linux Mint).
 * MintKeeper was formerly সহজ ক্লিয়ার / Sohoj Clear.
 *
 * Curation policy
 * ---------------
 * - Hand-picked list, weighted toward software engineers, plus the
 *   everyday apps a Mint user is most likely to ask for. This is not a
 *   mirror of the whole repository — fewer, trusted entries beat a
 *   long list nobody checked.
 * - Every name here was verified before it was added: `apt` entries use
 *   the exact package name from the Linux Mint 22 / Ubuntu 24.04
 *   (noble) repositories, and `flatpak` entries use the exact Flathub
 *   app ID. Anything that could not be verified was left out rather
 *   than guessed — a wrong package name is a broken button.
 * - No entry depends on a third-party repository or a vendor .deb
 *   download. If an app is not in the Mint/Ubuntu repos or on Flathub,
 *   it does not belong in this catalog.
 * - Linux Mint ships with Flatpak and Flathub enabled out of the box,
 *   so flatpak entries install without any extra setup.
 * - Some apps need a re-login, a restart, or a large download after
 *   installing; those carry a Bangla `note` the UI should show before
 *   or right after install.
 *
 * Entry shape: { id, name, category, source, package, description,
 *                descriptionEn, note?, noteEn?, keywords? }
 * `description` and `note` are Bangla; `descriptionEn` and `noteEn` are
 * their English translations (the UI is bilingual Bangla/English), and
 * categories likewise carry `label` (Bangla) and `labelEn` (English).
 * `name` stays the product's own English name so users recognise it.
 */

const CATEGORIES = [
  { id: 'editors', label: 'কোড এডিটর ও IDE', labelEn: 'Code Editors & IDEs', icon: 'code' },
  { id: 'languages', label: 'প্রোগ্রামিং ভাষা ও রানটাইম', labelEn: 'Programming Languages & Runtimes', icon: 'terminal' },
  { id: 'database', label: 'ডেটাবেস', labelEn: 'Databases', icon: 'database' },
  { id: 'devops', label: 'DevOps ও সার্ভার', labelEn: 'DevOps & Servers', icon: 'server' },
  { id: 'api', label: 'API ও নেটওয়ার্ক টুল', labelEn: 'API & Network Tools', icon: 'network' },
  { id: 'design', label: 'ডিজাইন ও ছবি', labelEn: 'Design & Images', icon: 'palette' },
  { id: 'office', label: 'অফিস ও নথি', labelEn: 'Office & Documents', icon: 'briefcase' },
  { id: 'internet', label: 'ইন্টারনেট ও যোগাযোগ', labelEn: 'Internet & Communication', icon: 'globe' },
  { id: 'media', label: 'মিডিয়া ও ভিডিও', labelEn: 'Media & Video', icon: 'film' },
  { id: 'system', label: 'সিস্টেম টুল', labelEn: 'System Tools', icon: 'wrench' },
  { id: 'security', label: 'নিরাপত্তা ও ব্যাকআপ', labelEn: 'Security & Backup', icon: 'shield' },
  { id: 'games', label: 'খেলা ও মজা', labelEn: 'Games & Fun', icon: 'gamepad2' },
];

const CATALOG = [
  // ---- কোড এডিটর ও IDE -------------------------------------------------
  {
    id: 'vscode', name: 'Visual Studio Code', category: 'editors',
    source: 'flatpak', package: 'com.visualstudio.code',
    description: 'সবচেয়ে জনপ্রিয় কোড এডিটর; প্রায় সব ভাষার কোড লেখা যায়।',
    descriptionEn: 'The most popular code editor; you can write code in almost any language.',
    keywords: ['vscode', 'code', 'editor', 'কোড', 'এডিটর'],
  },
  {
    id: 'intellij-idea-community', name: 'IntelliJ IDEA Community', category: 'editors',
    source: 'flatpak', package: 'com.jetbrains.IntelliJ-IDEA-Community',
    description: 'Java ও Kotlin প্রোগ্রাম বানানোর শক্তিশালী IDE।',
    descriptionEn: 'A powerful IDE for building Java and Kotlin programs.',
    note: 'ডাউনলোডের আকার বড়।',
    noteEn: 'Large download.',
    keywords: ['intellij', 'idea', 'java', 'kotlin', 'jetbrains'],
  },
  {
    id: 'pycharm-community', name: 'PyCharm Community', category: 'editors',
    source: 'flatpak', package: 'com.jetbrains.PyCharm-Community',
    description: 'Python কোড লেখা ও চালানোর জন্য তৈরি IDE।',
    descriptionEn: 'An IDE made for writing and running Python code.',
    note: 'ডাউনলোডের আকার বড়।',
    noteEn: 'Large download.',
    keywords: ['pycharm', 'python', 'jetbrains', 'django'],
  },
  {
    id: 'android-studio', name: 'Android Studio', category: 'editors',
    source: 'flatpak', package: 'com.google.AndroidStudio',
    description: 'Android ফোনের অ্যাপ বানানোর অফিসিয়াল টুল।',
    descriptionEn: 'The official tool for building Android phone apps.',
    note: 'ডাউনলোড অনেক বড়, ডিস্কে জায়গাও বেশি লাগে।',
    noteEn: 'The download is very large, and it needs a lot of disk space too.',
    keywords: ['android', 'studio', 'kotlin', 'java', 'অ্যাপ'],
  },
  {
    id: 'sublime-text', name: 'Sublime Text', category: 'editors',
    source: 'flatpak', package: 'com.sublimetext.three',
    description: 'হালকা ও দ্রুত কোড এডিটর।',
    descriptionEn: 'A light and fast code editor.',
    keywords: ['sublime', 'editor', 'এডিটর'],
  },
  {
    id: 'neovim', name: 'Neovim', category: 'editors',
    source: 'apt', package: 'neovim',
    description: 'টার্মিনালে চলা আধুনিক ও দ্রুত কোড এডিটর।',
    descriptionEn: 'A modern, fast code editor that runs in the terminal.',
    keywords: ['neovim', 'nvim', 'vim', 'terminal', 'টার্মিনাল'],
  },
  {
    id: 'vim', name: 'Vim', category: 'editors',
    source: 'apt', package: 'vim',
    description: 'টার্মিনালের ক্লাসিক কোড এডিটর, প্রায় সব সার্ভারে থাকে।',
    descriptionEn: 'The classic terminal code editor, found on almost every server.',
    keywords: ['vim', 'vi', 'terminal', 'টার্মিনাল'],
  },
  {
    id: 'emacs', name: 'Emacs', category: 'editors',
    source: 'apt', package: 'emacs',
    description: 'কোড লেখা থেকে নোট নেওয়া — অনেক কাজের পুরনো শক্তিশালী এডিটর।',
    descriptionEn: 'An old, powerful editor for many tasks, from writing code to taking notes.',
    keywords: ['emacs', 'editor', 'এডিটর'],
  },
  {
    id: 'geany', name: 'Geany', category: 'editors',
    source: 'apt', package: 'geany',
    description: 'হালকা ও সহজ কোড এডিটর, নতুনদের জন্য ভালো।',
    descriptionEn: 'A light and simple code editor, good for beginners.',
    keywords: ['geany', 'editor', 'হালকা'],
  },
  {
    id: 'kate', name: 'Kate', category: 'editors',
    source: 'apt', package: 'kate',
    description: 'KDE-র সুন্দর ও শক্তিশালী টেক্সট ও কোড এডিটর।',
    descriptionEn: 'KDE\'s beautiful and powerful text and code editor.',
    keywords: ['kate', 'kde', 'editor'],
  },
  {
    id: 'zed', name: 'Zed', category: 'editors',
    source: 'flatpak', package: 'dev.zed.Zed',
    description: 'খুব দ্রুতগতির নতুন প্রজন্মের কোড এডিটর।',
    descriptionEn: 'A very fast, next-generation code editor.',
    keywords: ['zed', 'editor', 'দ্রুত'],
  },
  {
    id: 'eclipse', name: 'Eclipse IDE for Java', category: 'editors',
    source: 'flatpak', package: 'org.eclipse.Java',
    description: 'Java প্রোগ্রাম বানানোর পুরনো ও পরিচিত IDE।',
    descriptionEn: 'An old and well-known IDE for building Java programs.',
    note: 'ডাউনলোডের আকার বড়।',
    noteEn: 'Large download.',
    keywords: ['eclipse', 'java', 'ide'],
  },

  // ---- প্রোগ্রামিং ভাষা ও রানটাইম ---------------------------------------
  {
    id: 'git', name: 'Git', category: 'languages',
    source: 'apt', package: 'git',
    description: 'কোডের ইতিহাস রাখা ও দলগত কাজের জন্য ভার্সন কন্ট্রোল টুল।',
    descriptionEn: 'A version control tool for keeping code history and working in a team.',
    keywords: ['git', 'github', 'version', 'ভার্সন'],
  },
  {
    id: 'nodejs', name: 'Node.js', category: 'languages',
    source: 'apt', package: 'nodejs',
    description: 'JavaScript দিয়ে সার্ভার ও ওয়েব অ্যাপ চালানোর রানটাইম।',
    descriptionEn: 'A runtime for running servers and web apps with JavaScript.',
    note: 'এখানকার সংস্করণ কিছুটা পুরনো হতে পারে; নতুন লাগলে nvm দিয়ে বসান।',
    noteEn: 'The version here may be somewhat old; install with nvm if you need a newer one.',
    keywords: ['node', 'nodejs', 'javascript', 'npm', 'js'],
  },
  {
    id: 'python3-pip', name: 'Python pip', category: 'languages',
    source: 'apt', package: 'python3-pip',
    description: 'Python প্যাকেজ বসানোর pip; সাথে venv বসালে আলাদা পরিবেশ বানানো যায়।',
    descriptionEn: 'pip for installing Python packages; with venv installed alongside, you can make separate environments.',
    keywords: ['python', 'pip', 'package', 'পাইথন'],
  },
  {
    id: 'python3-venv', name: 'Python venv', category: 'languages',
    source: 'apt', package: 'python3-venv',
    description: 'Python-এর আলাদা ভার্চুয়াল পরিবেশ বানানোর টুল।',
    descriptionEn: 'A tool for making separate virtual environments for Python.',
    keywords: ['python', 'venv', 'virtualenv', 'পাইথন'],
  },
  {
    id: 'openjdk-21', name: 'OpenJDK 21', category: 'languages',
    source: 'apt', package: 'openjdk-21-jdk',
    description: 'Java প্রোগ্রাম বানানো ও চালানোর কিট (JDK 21)।',
    descriptionEn: 'A kit for building and running Java programs (JDK 21).',
    keywords: ['java', 'jdk', 'openjdk', 'জাভা'],
  },
  {
    id: 'golang', name: 'Go', category: 'languages',
    source: 'apt', package: 'golang-go',
    description: 'Go ভাষায় প্রোগ্রাম বানানোর কম্পাইলার ও টুল।',
    descriptionEn: 'The compiler and tools for building programs in the Go language.',
    keywords: ['go', 'golang'],
  },
  {
    id: 'rust-cargo', name: 'Rust (Cargo)', category: 'languages',
    source: 'apt', package: 'cargo',
    description: 'Rust ভাষার প্যাকেজ ম্যানেজার; সাথে Rust কম্পাইলারও আসে।',
    descriptionEn: 'The Rust language package manager; the Rust compiler comes with it too.',
    keywords: ['rust', 'cargo'],
  },
  {
    id: 'php', name: 'PHP', category: 'languages',
    source: 'apt', package: 'php',
    description: 'ওয়েবসাইট বানানোর জনপ্রিয় ভাষা PHP।',
    descriptionEn: 'PHP, the popular language for building websites.',
    keywords: ['php', 'laravel', 'wordpress', 'ওয়েব'],
  },
  {
    id: 'ruby', name: 'Ruby', category: 'languages',
    source: 'apt', package: 'ruby-full',
    description: 'Ruby ভাষা ও তার দরকারি সব টুল একসাথে।',
    descriptionEn: 'The Ruby language with all its essential tools together.',
    keywords: ['ruby', 'rails'],
  },
  {
    id: 'dotnet-sdk', name: '.NET SDK 8', category: 'languages',
    source: 'apt', package: 'dotnet-sdk-8.0',
    description: 'C# ও .NET অ্যাপ বানানোর SDK (সংস্করণ 8)।',
    descriptionEn: 'The SDK for building C# and .NET apps (version 8).',
    note: 'ডাউনলোডের আকার বড়।',
    noteEn: 'Large download.',
    keywords: ['dotnet', 'csharp', 'c#', 'asp.net'],
  },
  {
    id: 'build-essential', name: 'Build Essential (GCC)', category: 'languages',
    source: 'apt', package: 'build-essential',
    description: 'C ও C++ প্রোগ্রাম কম্পাইল করার মূল টুলগুলো একসাথে।',
    descriptionEn: 'The core tools for compiling C and C++ programs, all together.',
    keywords: ['gcc', 'g++', 'c', 'cpp', 'compiler', 'make'],
  },
  {
    id: 'cmake', name: 'CMake', category: 'languages',
    source: 'apt', package: 'cmake',
    description: 'বড় C ও C++ প্রজেক্ট বিল্ড করার টুল।',
    descriptionEn: 'A tool for building large C and C++ projects.',
    keywords: ['cmake', 'cpp', 'build'],
  },
  {
    id: 'sqlite3-cli', name: 'SQLite3 CLI', category: 'languages',
    source: 'apt', package: 'sqlite3',
    description: 'টার্মিনাল থেকে SQLite ডেটাবেস চালানোর টুল।',
    descriptionEn: 'A tool for running SQLite databases from the terminal.',
    keywords: ['sqlite', 'sql', 'database', 'ডেটাবেস'],
  },

  // ---- ডেটাবেস ----------------------------------------------------------
  {
    id: 'postgresql', name: 'PostgreSQL', category: 'database',
    source: 'apt', package: 'postgresql',
    description: 'শক্তিশালী ও জনপ্রিয় ডেটাবেস সার্ভার।',
    descriptionEn: 'A powerful and popular database server.',
    note: 'বসানোর পর সার্ভিস নিজে নিজে চালু হয়ে যায়।',
    noteEn: 'The service starts by itself after installation.',
    keywords: ['postgres', 'postgresql', 'sql', 'database', 'ডেটাবেস'],
  },
  {
    id: 'mariadb', name: 'MariaDB Server', category: 'database',
    source: 'apt', package: 'mariadb-server',
    description: 'MySQL-এর বদলে ব্যবহার করা যায় এমন ডেটাবেস সার্ভার।',
    descriptionEn: 'A database server that can be used in place of MySQL.',
    note: 'প্রথমবার root পাসওয়ার্ড ঠিক করে নিতে হয়।',
    noteEn: 'You need to set the root password the first time.',
    keywords: ['mariadb', 'mysql', 'sql', 'database', 'ডেটাবেস'],
  },
  {
    id: 'redis', name: 'Redis', category: 'database',
    source: 'apt', package: 'redis-server',
    description: 'মেমোরিতে চলা দ্রুত ক্যাশ ও ডেটা স্টোর।',
    descriptionEn: 'A fast in-memory cache and data store.',
    keywords: ['redis', 'cache', 'ক্যাশ'],
  },
  {
    id: 'dbeaver', name: 'DBeaver Community', category: 'database',
    source: 'flatpak', package: 'io.dbeaver.DBeaverCommunity',
    description: 'সব ধরনের ডেটাবেস দেখা ও চালানোর গ্রাফিক্যাল টুল।',
    descriptionEn: 'A graphical tool for viewing and managing all kinds of databases.',
    keywords: ['dbeaver', 'sql', 'database', 'ডেটাবেস'],
  },
  {
    id: 'sqlitebrowser', name: 'DB Browser for SQLite', category: 'database',
    source: 'apt', package: 'sqlitebrowser',
    description: 'SQLite ডেটাবেস ফাইল খুলে দেখা ও বদলানোর সহজ টুল।',
    descriptionEn: 'A simple tool for opening, viewing and changing SQLite database files.',
    keywords: ['sqlite', 'browser', 'database', 'ডেটাবেস'],
  },
  {
    id: 'mongodb-compass', name: 'MongoDB Compass', category: 'database',
    source: 'flatpak', package: 'com.mongodb.Compass',
    description: 'MongoDB ডেটাবেস দেখা ও খোঁজার গ্রাফিক্যাল টুল।',
    descriptionEn: 'A graphical tool for viewing and searching MongoDB databases.',
    note: 'MongoDB সার্ভার আলাদা করে বসাতে হয়; এটি শুধু দেখার টুল।',
    noteEn: 'The MongoDB server must be installed separately; this is only a viewing tool.',
    keywords: ['mongodb', 'mongo', 'compass', 'nosql', 'ডেটাবেস'],
  },

  // ---- DevOps ও সার্ভার --------------------------------------------------
  {
    id: 'docker', name: 'Docker', category: 'devops',
    source: 'apt', package: 'docker.io',
    description: 'অ্যাপকে কন্টেইনারে চালানোর জনপ্রিয় টুল।',
    descriptionEn: 'A popular tool for running apps in containers.',
    note: 'sudo ছাড়া চালাতে নিজেকে docker গ্রুপে যোগ করে লগআউট-লগইন করতে হয়।',
    noteEn: 'To run it without sudo, add yourself to the docker group and log out and back in.',
    keywords: ['docker', 'container', 'কন্টেইনার'],
  },
  {
    id: 'docker-compose', name: 'Docker Compose', category: 'devops',
    source: 'apt', package: 'docker-compose-v2',
    description: 'একসাথে অনেক কন্টেইনার চালানোর Compose প্লাগইন।',
    descriptionEn: 'The Compose plugin for running many containers together.',
    keywords: ['docker', 'compose', 'container', 'কন্টেইনার'],
  },
  {
    id: 'nginx', name: 'Nginx', category: 'devops',
    source: 'apt', package: 'nginx',
    description: 'ওয়েবসাইট চালানোর দ্রুত ও হালকা ওয়েব সার্ভার।',
    descriptionEn: 'A fast, light web server for running websites.',
    keywords: ['nginx', 'web', 'server', 'সার্ভার'],
  },
  {
    id: 'apache', name: 'Apache HTTP Server', category: 'devops',
    source: 'apt', package: 'apache2',
    description: 'বহুল ব্যবহৃত ওয়েব সার্ভার।',
    descriptionEn: 'A widely used web server.',
    keywords: ['apache', 'web', 'server', 'সার্ভার'],
  },
  {
    id: 'virtualbox', name: 'VirtualBox', category: 'devops',
    source: 'apt', package: 'virtualbox',
    description: 'কম্পিউটারের ভেতরে আরেকটা কম্পিউটার (ভার্চুয়াল মেশিন) চালানোর টুল।',
    descriptionEn: 'A tool for running another computer (a virtual machine) inside your computer.',
    note: 'বসানোর পর কম্পিউটার রিস্টার্ট লাগতে পারে।',
    noteEn: 'You may need to restart the computer after installing.',
    keywords: ['virtualbox', 'vm', 'virtual', 'ভার্চুয়াল'],
  },
  {
    id: 'ansible', name: 'Ansible', category: 'devops',
    source: 'apt', package: 'ansible',
    description: 'অনেক সার্ভার একসাথে সাজানো ও চালানোর অটোমেশন টুল।',
    descriptionEn: 'An automation tool for setting up and running many servers together.',
    keywords: ['ansible', 'automation', 'devops', 'সার্ভার'],
  },
  {
    id: 'openssh-server', name: 'OpenSSH Server', category: 'devops',
    source: 'apt', package: 'openssh-server',
    description: 'অন্য কম্পিউটার থেকে এই কম্পিউটারে ঢোকার SSH সার্ভার।',
    descriptionEn: 'An SSH server for connecting to this computer from another computer.',
    note: 'নিরাপত্তার জন্য শক্ত পাসওয়ার্ড বা SSH চাবি ব্যবহার করুন।',
    noteEn: 'For security, use a strong password or an SSH key.',
    keywords: ['ssh', 'openssh', 'remote', 'সার্ভার'],
  },
  {
    id: 'podman', name: 'Podman', category: 'devops',
    source: 'apt', package: 'podman',
    description: 'Docker-এর মতো কন্টেইনার টুল, root ছাড়াও চলে।',
    descriptionEn: 'A container tool like Docker that also runs without root.',
    keywords: ['podman', 'container', 'docker', 'কন্টেইনার'],
  },

  // ---- API ও নেটওয়ার্ক টুল ----------------------------------------------
  {
    id: 'postman', name: 'Postman', category: 'api',
    source: 'flatpak', package: 'com.getpostman.Postman',
    description: 'API পরীক্ষা করার সবচেয়ে জনপ্রিয় টুল।',
    descriptionEn: 'The most popular tool for testing APIs.',
    keywords: ['postman', 'api', 'rest'],
  },
  {
    id: 'insomnia', name: 'Insomnia', category: 'api',
    source: 'flatpak', package: 'rest.insomnia.Insomnia',
    description: 'API পরীক্ষা করার হালকা ও সুন্দর টুল।',
    descriptionEn: 'A light and beautiful tool for testing APIs.',
    keywords: ['insomnia', 'api', 'rest'],
  },
  {
    id: 'filezilla', name: 'FileZilla', category: 'api',
    source: 'apt', package: 'filezilla',
    description: 'FTP দিয়ে সার্ভারে ফাইল পাঠানো ও আনার টুল।',
    descriptionEn: 'A tool for sending files to and fetching them from a server over FTP.',
    keywords: ['filezilla', 'ftp', 'sftp', 'ফাইল'],
  },
  {
    id: 'wireshark', name: 'Wireshark', category: 'api',
    source: 'apt', package: 'wireshark',
    description: 'নেটওয়ার্কে কী যাচ্ছে-আসছে তা দেখার টুল।',
    descriptionEn: 'A tool for seeing what is going in and out over the network.',
    note: 'বসানোর সময় ক্যাপচার অনুমতির প্রশ্ন আসবে; হ্যাঁ বললে সাধারণ ব্যবহারকারীও প্যাকেট ধরতে পারবে।',
    noteEn: 'During installation it will ask about capture permission; saying yes lets regular users capture packets too.',
    keywords: ['wireshark', 'network', 'packet', 'নেটওয়ার্ক'],
  },
  {
    id: 'qbittorrent', name: 'qBittorrent', category: 'api',
    source: 'apt', package: 'qbittorrent',
    description: 'টরেন্ট ফাইল ডাউনলোড করার টুল, বিজ্ঞাপন নেই।',
    descriptionEn: 'A tool for downloading torrent files, with no ads.',
    keywords: ['qbittorrent', 'torrent', 'download', 'ডাউনলোড'],
  },
  {
    id: 'curl', name: 'curl', category: 'api',
    source: 'apt', package: 'curl',
    description: 'টার্মিনাল থেকে ওয়েব ঠিকানায় অনুরোধ পাঠানোর টুল।',
    descriptionEn: 'A tool for sending requests to web addresses from the terminal.',
    keywords: ['curl', 'http', 'api', 'টার্মিনাল'],
  },
  {
    id: 'httpie', name: 'HTTPie', category: 'api',
    source: 'apt', package: 'httpie',
    description: 'টার্মিনাল থেকে সহজে API পরীক্ষা করার টুল।',
    descriptionEn: 'A tool for easily testing APIs from the terminal.',
    keywords: ['httpie', 'http', 'api', 'টার্মিনাল'],
  },

  // ---- ডিজাইন ও ছবি ------------------------------------------------------
  {
    id: 'gimp', name: 'GIMP', category: 'design',
    source: 'apt', package: 'gimp',
    description: 'ছবি সম্পাদনার ফ্রি ও শক্তিশালী টুল, Photoshop-এর বিকল্প।',
    descriptionEn: 'A free, powerful image-editing tool, an alternative to Photoshop.',
    keywords: ['gimp', 'photo', 'image', 'ছবি'],
  },
  {
    id: 'inkscape', name: 'Inkscape', category: 'design',
    source: 'apt', package: 'inkscape',
    description: 'লোগো ও ভেক্টর ছবি আঁকার টুল।',
    descriptionEn: 'A tool for drawing logos and vector images.',
    keywords: ['inkscape', 'vector', 'logo', 'লোগো'],
  },
  {
    id: 'blender', name: 'Blender', category: 'design',
    source: 'apt', package: 'blender',
    description: 'থ্রিডি মডেল, অ্যানিমেশন ও ভিডিও বানানোর টুল।',
    descriptionEn: 'A tool for making 3D models, animations and videos.',
    note: 'ডাউনলোড বড়; ভালো গ্রাফিক্স কার্ড থাকলে সুবিধা হয়।',
    noteEn: 'The download is large; a good graphics card helps.',
    keywords: ['blender', '3d', 'animation', 'থ্রিডি'],
  },
  {
    id: 'krita', name: 'Krita', category: 'design',
    source: 'apt', package: 'krita',
    description: 'ডিজিটাল ছবি আঁকার জন্য তৈরি টুল।',
    descriptionEn: 'A tool made for drawing digital art.',
    keywords: ['krita', 'drawing', 'paint', 'আঁকা'],
  },
  {
    id: 'darktable', name: 'darktable', category: 'design',
    source: 'apt', package: 'darktable',
    description: 'ক্যামেরার RAW ছবি সম্পাদনার টুল।',
    descriptionEn: 'A tool for editing camera RAW photos.',
    keywords: ['darktable', 'raw', 'photo', 'ছবি'],
  },
  {
    id: 'scribus', name: 'Scribus', category: 'design',
    source: 'apt', package: 'scribus',
    description: 'বই, লিফলেট ও পোস্টার সাজানোর টুল।',
    descriptionEn: 'A tool for laying out books, leaflets and posters.',
    keywords: ['scribus', 'poster', 'print', 'পোস্টার'],
  },

  // ---- অফিস ও নথি --------------------------------------------------------
  {
    id: 'libreoffice', name: 'LibreOffice', category: 'office',
    source: 'apt', package: 'libreoffice',
    description: 'Word, Excel, PowerPoint-এর ফ্রি বিকল্প অফিস স্যুট।',
    descriptionEn: 'A free office suite, an alternative to Word, Excel and PowerPoint.',
    note: 'Linux Mint-এ এটি আগেই বসানো থাকে।',
    noteEn: 'This is already installed on Linux Mint.',
    keywords: ['libreoffice', 'word', 'excel', 'office', 'অফিস'],
  },
  {
    id: 'thunderbird', name: 'Thunderbird', category: 'office',
    source: 'apt', package: 'thunderbird',
    description: 'ইমেইল পড়া ও পাঠানোর টুল।',
    descriptionEn: 'A tool for reading and sending email.',
    note: 'Linux Mint-এ এটি আগেই বসানো থাকে।',
    noteEn: 'This is already installed on Linux Mint.',
    keywords: ['thunderbird', 'email', 'mail', 'ইমেইল'],
  },
  {
    id: 'onlyoffice', name: 'ONLYOFFICE Desktop', category: 'office',
    source: 'flatpak', package: 'org.onlyoffice.desktopeditors',
    description: 'Microsoft Office ফাইলের সাথে ভালো মেলে এমন অফিস স্যুট।',
    descriptionEn: 'An office suite that matches Microsoft Office files well.',
    keywords: ['onlyoffice', 'word', 'excel', 'office', 'অফিস'],
  },
  {
    id: 'obsidian', name: 'Obsidian', category: 'office',
    source: 'flatpak', package: 'md.obsidian.Obsidian',
    description: 'নোট লেখা ও নোটগুলো জুড়ে রাখার জনপ্রিয় টুল।',
    descriptionEn: 'A popular tool for writing notes and linking them together.',
    keywords: ['obsidian', 'notes', 'markdown', 'নোট'],
  },
  {
    id: 'joplin', name: 'Joplin', category: 'office',
    source: 'flatpak', package: 'net.cozic.joplin_desktop',
    description: 'নোট লেখার টুল, ফোনের সাথে মিলিয়ে রাখা যায়।',
    descriptionEn: 'A note-taking tool that can sync with your phone.',
    keywords: ['joplin', 'notes', 'নোট'],
  },
  {
    id: 'zotero', name: 'Zotero', category: 'office',
    source: 'flatpak', package: 'org.zotero.Zotero',
    description: 'গবেষণার বই ও প্রবন্ধ সাজিয়ে রাখার টুল।',
    descriptionEn: 'A tool for organising research books and articles.',
    keywords: ['zotero', 'research', 'reference', 'গবেষণা'],
  },
  {
    id: 'calibre', name: 'Calibre', category: 'office',
    source: 'apt', package: 'calibre',
    description: 'ই-বুক পড়া ও সাজিয়ে রাখার টুল।',
    descriptionEn: 'A tool for reading and organising e-books.',
    keywords: ['calibre', 'ebook', 'book', 'বই'],
  },

  // ---- ইন্টারনেট ও যোগাযোগ ----------------------------------------------
  {
    id: 'google-chrome', name: 'Google Chrome', category: 'internet',
    source: 'flatpak', package: 'com.google.Chrome',
    description: 'Google-এর জনপ্রিয় ওয়েব ব্রাউজার।',
    descriptionEn: 'Google\'s popular web browser.',
    keywords: ['chrome', 'browser', 'google', 'ব্রাউজার'],
  },
  {
    id: 'brave', name: 'Brave Browser', category: 'internet',
    source: 'flatpak', package: 'com.brave.Browser',
    description: 'বিজ্ঞাপন আটকায় এমন দ্রুত ব্রাউজার।',
    descriptionEn: 'A fast browser that blocks ads.',
    keywords: ['brave', 'browser', 'ব্রাউজার'],
  },
  {
    id: 'telegram', name: 'Telegram Desktop', category: 'internet',
    source: 'flatpak', package: 'org.telegram.desktop',
    description: 'Telegram মেসেজ পাঠানোর ডেস্কটপ অ্যাপ।',
    descriptionEn: 'The desktop app for sending Telegram messages.',
    keywords: ['telegram', 'chat', 'message', 'মেসেজ'],
  },
  {
    id: 'discord', name: 'Discord', category: 'internet',
    source: 'flatpak', package: 'com.discordapp.Discord',
    description: 'বন্ধু ও কমিউনিটির সাথে চ্যাট ও ভয়েসের অ্যাপ।',
    descriptionEn: 'An app for chat and voice with friends and communities.',
    keywords: ['discord', 'chat', 'voice', 'চ্যাট'],
  },
  {
    id: 'zoom', name: 'Zoom', category: 'internet',
    source: 'flatpak', package: 'us.zoom.Zoom',
    description: 'ভিডিও মিটিং করার অ্যাপ।',
    descriptionEn: 'An app for video meetings.',
    keywords: ['zoom', 'meeting', 'video', 'মিটিং'],
  },
  {
    id: 'slack', name: 'Slack', category: 'internet',
    source: 'flatpak', package: 'com.slack.Slack',
    description: 'অফিসের দলগত চ্যাটের অ্যাপ।',
    descriptionEn: 'An app for team chat at work.',
    keywords: ['slack', 'chat', 'office', 'চ্যাট'],
  },
  {
    id: 'signal', name: 'Signal', category: 'internet',
    source: 'flatpak', package: 'org.signal.Signal',
    description: 'নিরাপদ ও গোপন মেসেজ পাঠানোর অ্যাপ।',
    descriptionEn: 'An app for sending secure, private messages.',
    keywords: ['signal', 'chat', 'message', 'মেসেজ'],
  },
  {
    id: 'spotify', name: 'Spotify', category: 'internet',
    source: 'flatpak', package: 'com.spotify.Client',
    description: 'গান শোনার জনপ্রিয় অ্যাপ।',
    descriptionEn: 'A popular app for listening to music.',
    keywords: ['spotify', 'music', 'song', 'গান'],
  },

  // ---- মিডিয়া ও ভিডিও ----------------------------------------------------
  {
    id: 'vlc', name: 'VLC', category: 'media',
    source: 'apt', package: 'vlc',
    description: 'প্রায় সব ধরনের ভিডিও ও গান চালানোর প্লেয়ার।',
    descriptionEn: 'A player for almost every kind of video and music.',
    note: 'Linux Mint-এ এটি আগেই বসানো থাকে।',
    noteEn: 'This is already installed on Linux Mint.',
    keywords: ['vlc', 'video', 'player', 'ভিডিও'],
  },
  {
    id: 'obs-studio', name: 'OBS Studio', category: 'media',
    source: 'apt', package: 'obs-studio',
    description: 'স্ক্রিন রেকর্ড ও লাইভ স্ট্রিম করার টুল।',
    descriptionEn: 'A tool for recording the screen and live streaming.',
    keywords: ['obs', 'record', 'stream', 'রেকর্ড'],
  },
  {
    id: 'audacity', name: 'Audacity', category: 'media',
    source: 'apt', package: 'audacity',
    description: 'শব্দ রেকর্ড ও সম্পাদনার টুল।',
    descriptionEn: 'A tool for recording and editing audio.',
    keywords: ['audacity', 'audio', 'sound', 'শব্দ'],
  },
  {
    id: 'kdenlive', name: 'Kdenlive', category: 'media',
    source: 'apt', package: 'kdenlive',
    description: 'ভিডিও সম্পাদনার শক্তিশালী টুল।',
    descriptionEn: 'A powerful video-editing tool.',
    note: 'ডাউনলোডের আকার বড়।',
    noteEn: 'Large download.',
    keywords: ['kdenlive', 'video', 'edit', 'ভিডিও'],
  },
  {
    id: 'handbrake', name: 'HandBrake', category: 'media',
    source: 'apt', package: 'handbrake',
    description: 'ভিডিওর ফরম্যাট ও আকার বদলানোর টুল।',
    descriptionEn: 'A tool for changing a video\'s format and size.',
    keywords: ['handbrake', 'video', 'convert', 'ভিডিও'],
  },
  {
    id: 'shotcut', name: 'Shotcut', category: 'media',
    source: 'flatpak', package: 'org.shotcut.Shotcut',
    description: 'সহজে ভিডিও সম্পাদনার টুল।',
    descriptionEn: 'A tool for editing video easily.',
    keywords: ['shotcut', 'video', 'edit', 'ভিডিও'],
  },
  {
    id: 'mpv', name: 'mpv', category: 'media',
    source: 'apt', package: 'mpv',
    description: 'হালকা ও দ্রুত ভিডিও প্লেয়ার।',
    descriptionEn: 'A light and fast video player.',
    keywords: ['mpv', 'video', 'player', 'ভিডিও'],
  },

  // ---- সিস্টেম টুল --------------------------------------------------------
  {
    id: 'gparted', name: 'GParted', category: 'system',
    source: 'apt', package: 'gparted',
    description: 'ডিস্কের পার্টিশন বানানো ও বদলানোর টুল।',
    descriptionEn: 'A tool for creating and changing disk partitions.',
    note: 'সাবধানে ব্যবহার করুন; ভুল হলে ডেটা মুছে যেতে পারে।',
    noteEn: 'Use it carefully; a mistake can erase data.',
    keywords: ['gparted', 'partition', 'disk', 'পার্টিশন'],
  },
  {
    id: 'htop', name: 'htop', category: 'system',
    source: 'apt', package: 'htop',
    description: 'টার্মিনালে CPU ও মেমোরি ব্যবহার দেখার টুল।',
    descriptionEn: 'A tool for seeing CPU and memory use in the terminal.',
    keywords: ['htop', 'cpu', 'memory', 'টার্মিনাল'],
  },
  {
    id: 'btop', name: 'btop', category: 'system',
    source: 'apt', package: 'btop',
    description: 'সুন্দর গ্রাফসহ সিস্টেমের অবস্থা দেখার টুল।',
    descriptionEn: 'A tool for seeing the system\'s state with nice graphs.',
    keywords: ['btop', 'cpu', 'memory', 'monitor'],
  },
  {
    id: 'neofetch', name: 'Neofetch', category: 'system',
    source: 'apt', package: 'neofetch',
    description: 'টার্মিনালে সিস্টেমের তথ্য সুন্দর করে দেখায়।',
    descriptionEn: 'Shows system information nicely in the terminal.',
    keywords: ['neofetch', 'system', 'info', 'তথ্য'],
  },
  {
    id: 'timeshift', name: 'Timeshift', category: 'system',
    source: 'apt', package: 'timeshift',
    description: 'সিস্টেমের ব্যাকআপ রেখে আগের অবস্থায় ফেরার টুল।',
    descriptionEn: 'A tool for backing up the system and returning to an earlier state.',
    note: 'Linux Mint-এ এটি আগেই বসানো থাকে।',
    noteEn: 'This is already installed on Linux Mint.',
    keywords: ['timeshift', 'backup', 'restore', 'ব্যাকআপ'],
  },
  {
    id: 'bleachbit', name: 'BleachBit', category: 'system',
    source: 'apt', package: 'bleachbit',
    description: 'অপ্রয়োজনীয় ফাইল মুছে জায়গা খালি করার টুল।',
    descriptionEn: 'A tool for deleting unnecessary files to free up space.',
    note: 'কী মুছছেন দেখে নিন; দরকারি ফাইলও মুছে যেতে পারে।',
    noteEn: 'Check what you are deleting; needed files can be deleted too.',
    keywords: ['bleachbit', 'clean', 'cache', 'পরিষ্কার'],
  },
  {
    id: 'synaptic', name: 'Synaptic', category: 'system',
    source: 'apt', package: 'synaptic',
    description: 'সফটওয়্যার প্যাকেজ খোঁজা ও বসানোর পুরনো নির্ভরযোগ্য টুল।',
    descriptionEn: 'An old, reliable tool for finding and installing software packages.',
    keywords: ['synaptic', 'package', 'apt', 'প্যাকেজ'],
  },
  {
    id: 'flatseal', name: 'Flatseal', category: 'system',
    source: 'flatpak', package: 'com.github.tchx84.Flatseal',
    description: 'Flatpak অ্যাপগুলোর অনুমতি নিয়ন্ত্রণের টুল।',
    descriptionEn: 'A tool for controlling Flatpak apps\' permissions.',
    keywords: ['flatseal', 'flatpak', 'permission', 'অনুমতি'],
  },
  {
    id: 'tmux', name: 'tmux', category: 'system',
    source: 'apt', package: 'tmux',
    description: 'এক টার্মিনালে অনেক কাজ একসাথে চালানোর টুল।',
    descriptionEn: 'A tool for running many tasks at once in one terminal.',
    keywords: ['tmux', 'terminal', 'টার্মিনাল'],
  },

  // ---- নিরাপত্তা ও ব্যাকআপ ------------------------------------------------
  {
    id: 'keepassxc', name: 'KeePassXC', category: 'security',
    source: 'apt', package: 'keepassxc',
    description: 'সব পাসওয়ার্ড নিরাপদে এক জায়গায় রাখার টুল।',
    descriptionEn: 'A tool for keeping all your passwords safely in one place.',
    keywords: ['keepassxc', 'password', 'পাসওয়ার্ড'],
  },
  {
    id: 'bitwarden', name: 'Bitwarden', category: 'security',
    source: 'flatpak', package: 'com.bitwarden.desktop',
    description: 'অনলাইনে মিলিয়ে রাখা পাসওয়ার্ড ম্যানেজার।',
    descriptionEn: 'A password manager that syncs online.',
    keywords: ['bitwarden', 'password', 'পাসওয়ার্ড'],
  },
  {
    id: 'clamtk', name: 'ClamTk (Antivirus)', category: 'security',
    source: 'apt', package: 'clamtk',
    description: 'ভাইরাস খোঁজার অ্যান্টিভাইরাস স্ক্যানার।',
    descriptionEn: 'An antivirus scanner for finding viruses.',
    keywords: ['clamtk', 'clamav', 'antivirus', 'virus', 'ভাইরাস'],
  },
  {
    id: 'gufw', name: 'Gufw (Firewall)', category: 'security',
    source: 'apt', package: 'gufw',
    description: 'ফায়ারওয়াল সহজে চালু ও বন্ধ করার টুল।',
    descriptionEn: 'A tool for easily turning the firewall on and off.',
    keywords: ['gufw', 'ufw', 'firewall', 'ফায়ারওয়াল'],
  },

  // ---- খেলা ও মজা --------------------------------------------------------
  {
    id: 'steam', name: 'Steam', category: 'games',
    source: 'flatpak', package: 'com.valvesoftware.Steam',
    description: 'গেম কেনা ও খেলার সবচেয়ে বড় প্ল্যাটফর্ম।',
    descriptionEn: 'The biggest platform for buying and playing games.',
    note: 'ডাউনলোড বড়; গেমের জন্য অনেক জায়গা লাগে।',
    noteEn: 'The download is large; games need a lot of space.',
    keywords: ['steam', 'game', 'গেম'],
  },
  {
    id: 'lutris', name: 'Lutris', category: 'games',
    source: 'flatpak', package: 'net.lutris.Lutris',
    description: 'Linux-এ নানা গেম বসানো ও চালানোর টুল।',
    descriptionEn: 'A tool for installing and running all kinds of games on Linux.',
    keywords: ['lutris', 'game', 'wine', 'গেম'],
  },
  {
    id: 'supertuxkart', name: 'SuperTuxKart', category: 'games',
    source: 'apt', package: 'supertuxkart',
    description: 'মজার কার্ট রেসিং গেম।',
    descriptionEn: 'A fun kart racing game.',
    keywords: ['supertuxkart', 'game', 'racing', 'গেম'],
  },
];

module.exports = { CATEGORIES, CATALOG };
