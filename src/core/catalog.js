'use strict';
/**
 * Curated one-click install catalog for সহজ ক্লিয়ার (Sohoj Clear, Linux Mint).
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
 *                note?, keywords? }
 * `description` and `note` are Bangla (the UI language); `name` stays
 * the product's own English name so users recognise it.
 */

const CATEGORIES = [
  { id: 'editors', label: 'কোড এডিটর ও IDE', icon: 'code' },
  { id: 'languages', label: 'প্রোগ্রামিং ভাষা ও রানটাইম', icon: 'terminal' },
  { id: 'database', label: 'ডেটাবেস', icon: 'database' },
  { id: 'devops', label: 'DevOps ও সার্ভার', icon: 'server' },
  { id: 'api', label: 'API ও নেটওয়ার্ক টুল', icon: 'network' },
  { id: 'design', label: 'ডিজাইন ও ছবি', icon: 'palette' },
  { id: 'office', label: 'অফিস ও নথি', icon: 'briefcase' },
  { id: 'internet', label: 'ইন্টারনেট ও যোগাযোগ', icon: 'globe' },
  { id: 'media', label: 'মিডিয়া ও ভিডিও', icon: 'film' },
  { id: 'system', label: 'সিস্টেম টুল', icon: 'wrench' },
  { id: 'security', label: 'নিরাপত্তা ও ব্যাকআপ', icon: 'shield' },
  { id: 'games', label: 'খেলা ও মজা', icon: 'gamepad2' },
];

const CATALOG = [
  // ---- কোড এডিটর ও IDE -------------------------------------------------
  {
    id: 'vscode', name: 'Visual Studio Code', category: 'editors',
    source: 'flatpak', package: 'com.visualstudio.code',
    description: 'সবচেয়ে জনপ্রিয় কোড এডিটর; প্রায় সব ভাষার কোড লেখা যায়।',
    keywords: ['vscode', 'code', 'editor', 'কোড', 'এডিটর'],
  },
  {
    id: 'intellij-idea-community', name: 'IntelliJ IDEA Community', category: 'editors',
    source: 'flatpak', package: 'com.jetbrains.IntelliJ-IDEA-Community',
    description: 'Java ও Kotlin প্রোগ্রাম বানানোর শক্তিশালী IDE।',
    note: 'ডাউনলোডের আকার বড়।',
    keywords: ['intellij', 'idea', 'java', 'kotlin', 'jetbrains'],
  },
  {
    id: 'pycharm-community', name: 'PyCharm Community', category: 'editors',
    source: 'flatpak', package: 'com.jetbrains.PyCharm-Community',
    description: 'Python কোড লেখা ও চালানোর জন্য তৈরি IDE।',
    note: 'ডাউনলোডের আকার বড়।',
    keywords: ['pycharm', 'python', 'jetbrains', 'django'],
  },
  {
    id: 'android-studio', name: 'Android Studio', category: 'editors',
    source: 'flatpak', package: 'com.google.AndroidStudio',
    description: 'Android ফোনের অ্যাপ বানানোর অফিসিয়াল টুল।',
    note: 'ডাউনলোড অনেক বড়, ডিস্কে জায়গাও বেশি লাগে।',
    keywords: ['android', 'studio', 'kotlin', 'java', 'অ্যাপ'],
  },
  {
    id: 'sublime-text', name: 'Sublime Text', category: 'editors',
    source: 'flatpak', package: 'com.sublimetext.three',
    description: 'হালকা ও দ্রুত কোড এডিটর।',
    keywords: ['sublime', 'editor', 'এডিটর'],
  },
  {
    id: 'neovim', name: 'Neovim', category: 'editors',
    source: 'apt', package: 'neovim',
    description: 'টার্মিনালে চলা আধুনিক ও দ্রুত কোড এডিটর।',
    keywords: ['neovim', 'nvim', 'vim', 'terminal', 'টার্মিনাল'],
  },
  {
    id: 'vim', name: 'Vim', category: 'editors',
    source: 'apt', package: 'vim',
    description: 'টার্মিনালের ক্লাসিক কোড এডিটর, প্রায় সব সার্ভারে থাকে।',
    keywords: ['vim', 'vi', 'terminal', 'টার্মিনাল'],
  },
  {
    id: 'emacs', name: 'Emacs', category: 'editors',
    source: 'apt', package: 'emacs',
    description: 'কোড লেখা থেকে নোট নেওয়া — অনেক কাজের পুরনো শক্তিশালী এডিটর।',
    keywords: ['emacs', 'editor', 'এডিটর'],
  },
  {
    id: 'geany', name: 'Geany', category: 'editors',
    source: 'apt', package: 'geany',
    description: 'হালকা ও সহজ কোড এডিটর, নতুনদের জন্য ভালো।',
    keywords: ['geany', 'editor', 'হালকা'],
  },
  {
    id: 'kate', name: 'Kate', category: 'editors',
    source: 'apt', package: 'kate',
    description: 'KDE-র সুন্দর ও শক্তিশালী টেক্সট ও কোড এডিটর।',
    keywords: ['kate', 'kde', 'editor'],
  },
  {
    id: 'zed', name: 'Zed', category: 'editors',
    source: 'flatpak', package: 'dev.zed.Zed',
    description: 'খুব দ্রুতগতির নতুন প্রজন্মের কোড এডিটর।',
    keywords: ['zed', 'editor', 'দ্রুত'],
  },
  {
    id: 'eclipse', name: 'Eclipse IDE for Java', category: 'editors',
    source: 'flatpak', package: 'org.eclipse.Java',
    description: 'Java প্রোগ্রাম বানানোর পুরনো ও পরিচিত IDE।',
    note: 'ডাউনলোডের আকার বড়।',
    keywords: ['eclipse', 'java', 'ide'],
  },

  // ---- প্রোগ্রামিং ভাষা ও রানটাইম ---------------------------------------
  {
    id: 'git', name: 'Git', category: 'languages',
    source: 'apt', package: 'git',
    description: 'কোডের ইতিহাস রাখা ও দলগত কাজের জন্য ভার্সন কন্ট্রোল টুল।',
    keywords: ['git', 'github', 'version', 'ভার্সন'],
  },
  {
    id: 'nodejs', name: 'Node.js', category: 'languages',
    source: 'apt', package: 'nodejs',
    description: 'JavaScript দিয়ে সার্ভার ও ওয়েব অ্যাপ চালানোর রানটাইম।',
    note: 'এখানকার সংস্করণ কিছুটা পুরনো হতে পারে; নতুন লাগলে nvm দিয়ে বসান।',
    keywords: ['node', 'nodejs', 'javascript', 'npm', 'js'],
  },
  {
    id: 'python3-pip', name: 'Python pip', category: 'languages',
    source: 'apt', package: 'python3-pip',
    description: 'Python প্যাকেজ বসানোর pip; সাথে venv বসালে আলাদা পরিবেশ বানানো যায়।',
    keywords: ['python', 'pip', 'package', 'পাইথন'],
  },
  {
    id: 'python3-venv', name: 'Python venv', category: 'languages',
    source: 'apt', package: 'python3-venv',
    description: 'Python-এর আলাদা ভার্চুয়াল পরিবেশ বানানোর টুল।',
    keywords: ['python', 'venv', 'virtualenv', 'পাইথন'],
  },
  {
    id: 'openjdk-21', name: 'OpenJDK 21', category: 'languages',
    source: 'apt', package: 'openjdk-21-jdk',
    description: 'Java প্রোগ্রাম বানানো ও চালানোর কিট (JDK 21)।',
    keywords: ['java', 'jdk', 'openjdk', 'জাভা'],
  },
  {
    id: 'golang', name: 'Go', category: 'languages',
    source: 'apt', package: 'golang-go',
    description: 'Go ভাষায় প্রোগ্রাম বানানোর কম্পাইলার ও টুল।',
    keywords: ['go', 'golang'],
  },
  {
    id: 'rust-cargo', name: 'Rust (Cargo)', category: 'languages',
    source: 'apt', package: 'cargo',
    description: 'Rust ভাষার প্যাকেজ ম্যানেজার; সাথে Rust কম্পাইলারও আসে।',
    keywords: ['rust', 'cargo'],
  },
  {
    id: 'php', name: 'PHP', category: 'languages',
    source: 'apt', package: 'php',
    description: 'ওয়েবসাইট বানানোর জনপ্রিয় ভাষা PHP।',
    keywords: ['php', 'laravel', 'wordpress', 'ওয়েব'],
  },
  {
    id: 'ruby', name: 'Ruby', category: 'languages',
    source: 'apt', package: 'ruby-full',
    description: 'Ruby ভাষা ও তার দরকারি সব টুল একসাথে।',
    keywords: ['ruby', 'rails'],
  },
  {
    id: 'dotnet-sdk', name: '.NET SDK 8', category: 'languages',
    source: 'apt', package: 'dotnet-sdk-8.0',
    description: 'C# ও .NET অ্যাপ বানানোর SDK (সংস্করণ 8)।',
    note: 'ডাউনলোডের আকার বড়।',
    keywords: ['dotnet', 'csharp', 'c#', 'asp.net'],
  },
  {
    id: 'build-essential', name: 'Build Essential (GCC)', category: 'languages',
    source: 'apt', package: 'build-essential',
    description: 'C ও C++ প্রোগ্রাম কম্পাইল করার মূল টুলগুলো একসাথে।',
    keywords: ['gcc', 'g++', 'c', 'cpp', 'compiler', 'make'],
  },
  {
    id: 'cmake', name: 'CMake', category: 'languages',
    source: 'apt', package: 'cmake',
    description: 'বড় C ও C++ প্রজেক্ট বিল্ড করার টুল।',
    keywords: ['cmake', 'cpp', 'build'],
  },
  {
    id: 'sqlite3-cli', name: 'SQLite3 CLI', category: 'languages',
    source: 'apt', package: 'sqlite3',
    description: 'টার্মিনাল থেকে SQLite ডেটাবেস চালানোর টুল।',
    keywords: ['sqlite', 'sql', 'database', 'ডেটাবেস'],
  },

  // ---- ডেটাবেস ----------------------------------------------------------
  {
    id: 'postgresql', name: 'PostgreSQL', category: 'database',
    source: 'apt', package: 'postgresql',
    description: 'শক্তিশালী ও জনপ্রিয় ডেটাবেস সার্ভার।',
    note: 'বসানোর পর সার্ভিস নিজে নিজে চালু হয়ে যায়।',
    keywords: ['postgres', 'postgresql', 'sql', 'database', 'ডেটাবেস'],
  },
  {
    id: 'mariadb', name: 'MariaDB Server', category: 'database',
    source: 'apt', package: 'mariadb-server',
    description: 'MySQL-এর বদলে ব্যবহার করা যায় এমন ডেটাবেস সার্ভার।',
    note: 'প্রথমবার root পাসওয়ার্ড ঠিক করে নিতে হয়।',
    keywords: ['mariadb', 'mysql', 'sql', 'database', 'ডেটাবেস'],
  },
  {
    id: 'redis', name: 'Redis', category: 'database',
    source: 'apt', package: 'redis-server',
    description: 'মেমোরিতে চলা দ্রুত ক্যাশ ও ডেটা স্টোর।',
    keywords: ['redis', 'cache', 'ক্যাশ'],
  },
  {
    id: 'dbeaver', name: 'DBeaver Community', category: 'database',
    source: 'flatpak', package: 'io.dbeaver.DBeaverCommunity',
    description: 'সব ধরনের ডেটাবেস দেখা ও চালানোর গ্রাফিক্যাল টুল।',
    keywords: ['dbeaver', 'sql', 'database', 'ডেটাবেস'],
  },
  {
    id: 'sqlitebrowser', name: 'DB Browser for SQLite', category: 'database',
    source: 'apt', package: 'sqlitebrowser',
    description: 'SQLite ডেটাবেস ফাইল খুলে দেখা ও বদলানোর সহজ টুল।',
    keywords: ['sqlite', 'browser', 'database', 'ডেটাবেস'],
  },
  {
    id: 'mongodb-compass', name: 'MongoDB Compass', category: 'database',
    source: 'flatpak', package: 'com.mongodb.Compass',
    description: 'MongoDB ডেটাবেস দেখা ও খোঁজার গ্রাফিক্যাল টুল।',
    note: 'MongoDB সার্ভার আলাদা করে বসাতে হয়; এটি শুধু দেখার টুল।',
    keywords: ['mongodb', 'mongo', 'compass', 'nosql', 'ডেটাবেস'],
  },

  // ---- DevOps ও সার্ভার --------------------------------------------------
  {
    id: 'docker', name: 'Docker', category: 'devops',
    source: 'apt', package: 'docker.io',
    description: 'অ্যাপকে কন্টেইনারে চালানোর জনপ্রিয় টুল।',
    note: 'sudo ছাড়া চালাতে নিজেকে docker গ্রুপে যোগ করে লগআউট-লগইন করতে হয়।',
    keywords: ['docker', 'container', 'কন্টেইনার'],
  },
  {
    id: 'docker-compose', name: 'Docker Compose', category: 'devops',
    source: 'apt', package: 'docker-compose-v2',
    description: 'একসাথে অনেক কন্টেইনার চালানোর Compose প্লাগইন।',
    keywords: ['docker', 'compose', 'container', 'কন্টেইনার'],
  },
  {
    id: 'nginx', name: 'Nginx', category: 'devops',
    source: 'apt', package: 'nginx',
    description: 'ওয়েবসাইট চালানোর দ্রুত ও হালকা ওয়েব সার্ভার।',
    keywords: ['nginx', 'web', 'server', 'সার্ভার'],
  },
  {
    id: 'apache', name: 'Apache HTTP Server', category: 'devops',
    source: 'apt', package: 'apache2',
    description: 'বহুল ব্যবহৃত ওয়েব সার্ভার।',
    keywords: ['apache', 'web', 'server', 'সার্ভার'],
  },
  {
    id: 'virtualbox', name: 'VirtualBox', category: 'devops',
    source: 'apt', package: 'virtualbox',
    description: 'কম্পিউটারের ভেতরে আরেকটা কম্পিউটার (ভার্চুয়াল মেশিন) চালানোর টুল।',
    note: 'বসানোর পর কম্পিউটার রিস্টার্ট লাগতে পারে।',
    keywords: ['virtualbox', 'vm', 'virtual', 'ভার্চুয়াল'],
  },
  {
    id: 'ansible', name: 'Ansible', category: 'devops',
    source: 'apt', package: 'ansible',
    description: 'অনেক সার্ভার একসাথে সাজানো ও চালানোর অটোমেশন টুল।',
    keywords: ['ansible', 'automation', 'devops', 'সার্ভার'],
  },
  {
    id: 'openssh-server', name: 'OpenSSH Server', category: 'devops',
    source: 'apt', package: 'openssh-server',
    description: 'অন্য কম্পিউটার থেকে এই কম্পিউটারে ঢোকার SSH সার্ভার।',
    note: 'নিরাপত্তার জন্য শক্ত পাসওয়ার্ড বা SSH চাবি ব্যবহার করুন।',
    keywords: ['ssh', 'openssh', 'remote', 'সার্ভার'],
  },
  {
    id: 'podman', name: 'Podman', category: 'devops',
    source: 'apt', package: 'podman',
    description: 'Docker-এর মতো কন্টেইনার টুল, root ছাড়াও চলে।',
    keywords: ['podman', 'container', 'docker', 'কন্টেইনার'],
  },

  // ---- API ও নেটওয়ার্ক টুল ----------------------------------------------
  {
    id: 'postman', name: 'Postman', category: 'api',
    source: 'flatpak', package: 'com.getpostman.Postman',
    description: 'API পরীক্ষা করার সবচেয়ে জনপ্রিয় টুল।',
    keywords: ['postman', 'api', 'rest'],
  },
  {
    id: 'insomnia', name: 'Insomnia', category: 'api',
    source: 'flatpak', package: 'rest.insomnia.Insomnia',
    description: 'API পরীক্ষা করার হালকা ও সুন্দর টুল।',
    keywords: ['insomnia', 'api', 'rest'],
  },
  {
    id: 'filezilla', name: 'FileZilla', category: 'api',
    source: 'apt', package: 'filezilla',
    description: 'FTP দিয়ে সার্ভারে ফাইল পাঠানো ও আনার টুল।',
    keywords: ['filezilla', 'ftp', 'sftp', 'ফাইল'],
  },
  {
    id: 'wireshark', name: 'Wireshark', category: 'api',
    source: 'apt', package: 'wireshark',
    description: 'নেটওয়ার্কে কী যাচ্ছে-আসছে তা দেখার টুল।',
    note: 'বসানোর সময় ক্যাপচার অনুমতির প্রশ্ন আসবে; হ্যাঁ বললে সাধারণ ব্যবহারকারীও প্যাকেট ধরতে পারবে।',
    keywords: ['wireshark', 'network', 'packet', 'নেটওয়ার্ক'],
  },
  {
    id: 'qbittorrent', name: 'qBittorrent', category: 'api',
    source: 'apt', package: 'qbittorrent',
    description: 'টরেন্ট ফাইল ডাউনলোড করার টুল, বিজ্ঞাপন নেই।',
    keywords: ['qbittorrent', 'torrent', 'download', 'ডাউনলোড'],
  },
  {
    id: 'curl', name: 'curl', category: 'api',
    source: 'apt', package: 'curl',
    description: 'টার্মিনাল থেকে ওয়েব ঠিকানায় অনুরোধ পাঠানোর টুল।',
    keywords: ['curl', 'http', 'api', 'টার্মিনাল'],
  },
  {
    id: 'httpie', name: 'HTTPie', category: 'api',
    source: 'apt', package: 'httpie',
    description: 'টার্মিনাল থেকে সহজে API পরীক্ষা করার টুল।',
    keywords: ['httpie', 'http', 'api', 'টার্মিনাল'],
  },

  // ---- ডিজাইন ও ছবি ------------------------------------------------------
  {
    id: 'gimp', name: 'GIMP', category: 'design',
    source: 'apt', package: 'gimp',
    description: 'ছবি সম্পাদনার ফ্রি ও শক্তিশালী টুল, Photoshop-এর বিকল্প।',
    keywords: ['gimp', 'photo', 'image', 'ছবি'],
  },
  {
    id: 'inkscape', name: 'Inkscape', category: 'design',
    source: 'apt', package: 'inkscape',
    description: 'লোগো ও ভেক্টর ছবি আঁকার টুল।',
    keywords: ['inkscape', 'vector', 'logo', 'লোগো'],
  },
  {
    id: 'blender', name: 'Blender', category: 'design',
    source: 'apt', package: 'blender',
    description: 'থ্রিডি মডেল, অ্যানিমেশন ও ভিডিও বানানোর টুল।',
    note: 'ডাউনলোড বড়; ভালো গ্রাফিক্স কার্ড থাকলে সুবিধা হয়।',
    keywords: ['blender', '3d', 'animation', 'থ্রিডি'],
  },
  {
    id: 'krita', name: 'Krita', category: 'design',
    source: 'apt', package: 'krita',
    description: 'ডিজিটাল ছবি আঁকার জন্য তৈরি টুল।',
    keywords: ['krita', 'drawing', 'paint', 'আঁকা'],
  },
  {
    id: 'darktable', name: 'darktable', category: 'design',
    source: 'apt', package: 'darktable',
    description: 'ক্যামেরার RAW ছবি সম্পাদনার টুল।',
    keywords: ['darktable', 'raw', 'photo', 'ছবি'],
  },
  {
    id: 'scribus', name: 'Scribus', category: 'design',
    source: 'apt', package: 'scribus',
    description: 'বই, লিফলেট ও পোস্টার সাজানোর টুল।',
    keywords: ['scribus', 'poster', 'print', 'পোস্টার'],
  },

  // ---- অফিস ও নথি --------------------------------------------------------
  {
    id: 'libreoffice', name: 'LibreOffice', category: 'office',
    source: 'apt', package: 'libreoffice',
    description: 'Word, Excel, PowerPoint-এর ফ্রি বিকল্প অফিস স্যুট।',
    note: 'Linux Mint-এ এটি আগেই বসানো থাকে।',
    keywords: ['libreoffice', 'word', 'excel', 'office', 'অফিস'],
  },
  {
    id: 'thunderbird', name: 'Thunderbird', category: 'office',
    source: 'apt', package: 'thunderbird',
    description: 'ইমেইল পড়া ও পাঠানোর টুল।',
    note: 'Linux Mint-এ এটি আগেই বসানো থাকে।',
    keywords: ['thunderbird', 'email', 'mail', 'ইমেইল'],
  },
  {
    id: 'onlyoffice', name: 'ONLYOFFICE Desktop', category: 'office',
    source: 'flatpak', package: 'org.onlyoffice.desktopeditors',
    description: 'Microsoft Office ফাইলের সাথে ভালো মেলে এমন অফিস স্যুট।',
    keywords: ['onlyoffice', 'word', 'excel', 'office', 'অফিস'],
  },
  {
    id: 'obsidian', name: 'Obsidian', category: 'office',
    source: 'flatpak', package: 'md.obsidian.Obsidian',
    description: 'নোট লেখা ও নোটগুলো জুড়ে রাখার জনপ্রিয় টুল।',
    keywords: ['obsidian', 'notes', 'markdown', 'নোট'],
  },
  {
    id: 'joplin', name: 'Joplin', category: 'office',
    source: 'flatpak', package: 'net.cozic.joplin_desktop',
    description: 'নোট লেখার টুল, ফোনের সাথে মিলিয়ে রাখা যায়।',
    keywords: ['joplin', 'notes', 'নোট'],
  },
  {
    id: 'zotero', name: 'Zotero', category: 'office',
    source: 'flatpak', package: 'org.zotero.Zotero',
    description: 'গবেষণার বই ও প্রবন্ধ সাজিয়ে রাখার টুল।',
    keywords: ['zotero', 'research', 'reference', 'গবেষণা'],
  },
  {
    id: 'calibre', name: 'Calibre', category: 'office',
    source: 'apt', package: 'calibre',
    description: 'ই-বুক পড়া ও সাজিয়ে রাখার টুল।',
    keywords: ['calibre', 'ebook', 'book', 'বই'],
  },

  // ---- ইন্টারনেট ও যোগাযোগ ----------------------------------------------
  {
    id: 'google-chrome', name: 'Google Chrome', category: 'internet',
    source: 'flatpak', package: 'com.google.Chrome',
    description: 'Google-এর জনপ্রিয় ওয়েব ব্রাউজার।',
    keywords: ['chrome', 'browser', 'google', 'ব্রাউজার'],
  },
  {
    id: 'brave', name: 'Brave Browser', category: 'internet',
    source: 'flatpak', package: 'com.brave.Browser',
    description: 'বিজ্ঞাপন আটকায় এমন দ্রুত ব্রাউজার।',
    keywords: ['brave', 'browser', 'ব্রাউজার'],
  },
  {
    id: 'telegram', name: 'Telegram Desktop', category: 'internet',
    source: 'flatpak', package: 'org.telegram.desktop',
    description: 'Telegram মেসেজ পাঠানোর ডেস্কটপ অ্যাপ।',
    keywords: ['telegram', 'chat', 'message', 'মেসেজ'],
  },
  {
    id: 'discord', name: 'Discord', category: 'internet',
    source: 'flatpak', package: 'com.discordapp.Discord',
    description: 'বন্ধু ও কমিউনিটির সাথে চ্যাট ও ভয়েসের অ্যাপ।',
    keywords: ['discord', 'chat', 'voice', 'চ্যাট'],
  },
  {
    id: 'zoom', name: 'Zoom', category: 'internet',
    source: 'flatpak', package: 'us.zoom.Zoom',
    description: 'ভিডিও মিটিং করার অ্যাপ।',
    keywords: ['zoom', 'meeting', 'video', 'মিটিং'],
  },
  {
    id: 'slack', name: 'Slack', category: 'internet',
    source: 'flatpak', package: 'com.slack.Slack',
    description: 'অফিসের দলগত চ্যাটের অ্যাপ।',
    keywords: ['slack', 'chat', 'office', 'চ্যাট'],
  },
  {
    id: 'signal', name: 'Signal', category: 'internet',
    source: 'flatpak', package: 'org.signal.Signal',
    description: 'নিরাপদ ও গোপন মেসেজ পাঠানোর অ্যাপ।',
    keywords: ['signal', 'chat', 'message', 'মেসেজ'],
  },
  {
    id: 'spotify', name: 'Spotify', category: 'internet',
    source: 'flatpak', package: 'com.spotify.Client',
    description: 'গান শোনার জনপ্রিয় অ্যাপ।',
    keywords: ['spotify', 'music', 'song', 'গান'],
  },

  // ---- মিডিয়া ও ভিডিও ----------------------------------------------------
  {
    id: 'vlc', name: 'VLC', category: 'media',
    source: 'apt', package: 'vlc',
    description: 'প্রায় সব ধরনের ভিডিও ও গান চালানোর প্লেয়ার।',
    note: 'Linux Mint-এ এটি আগেই বসানো থাকে।',
    keywords: ['vlc', 'video', 'player', 'ভিডিও'],
  },
  {
    id: 'obs-studio', name: 'OBS Studio', category: 'media',
    source: 'apt', package: 'obs-studio',
    description: 'স্ক্রিন রেকর্ড ও লাইভ স্ট্রিম করার টুল।',
    keywords: ['obs', 'record', 'stream', 'রেকর্ড'],
  },
  {
    id: 'audacity', name: 'Audacity', category: 'media',
    source: 'apt', package: 'audacity',
    description: 'শব্দ রেকর্ড ও সম্পাদনার টুল।',
    keywords: ['audacity', 'audio', 'sound', 'শব্দ'],
  },
  {
    id: 'kdenlive', name: 'Kdenlive', category: 'media',
    source: 'apt', package: 'kdenlive',
    description: 'ভিডিও সম্পাদনার শক্তিশালী টুল।',
    note: 'ডাউনলোডের আকার বড়।',
    keywords: ['kdenlive', 'video', 'edit', 'ভিডিও'],
  },
  {
    id: 'handbrake', name: 'HandBrake', category: 'media',
    source: 'apt', package: 'handbrake',
    description: 'ভিডিওর ফরম্যাট ও আকার বদলানোর টুল।',
    keywords: ['handbrake', 'video', 'convert', 'ভিডিও'],
  },
  {
    id: 'shotcut', name: 'Shotcut', category: 'media',
    source: 'flatpak', package: 'org.shotcut.Shotcut',
    description: 'সহজে ভিডিও সম্পাদনার টুল।',
    keywords: ['shotcut', 'video', 'edit', 'ভিডিও'],
  },
  {
    id: 'mpv', name: 'mpv', category: 'media',
    source: 'apt', package: 'mpv',
    description: 'হালকা ও দ্রুত ভিডিও প্লেয়ার।',
    keywords: ['mpv', 'video', 'player', 'ভিডিও'],
  },

  // ---- সিস্টেম টুল --------------------------------------------------------
  {
    id: 'gparted', name: 'GParted', category: 'system',
    source: 'apt', package: 'gparted',
    description: 'ডিস্কের পার্টিশন বানানো ও বদলানোর টুল।',
    note: 'সাবধানে ব্যবহার করুন; ভুল হলে ডেটা মুছে যেতে পারে।',
    keywords: ['gparted', 'partition', 'disk', 'পার্টিশন'],
  },
  {
    id: 'htop', name: 'htop', category: 'system',
    source: 'apt', package: 'htop',
    description: 'টার্মিনালে CPU ও মেমোরি ব্যবহার দেখার টুল।',
    keywords: ['htop', 'cpu', 'memory', 'টার্মিনাল'],
  },
  {
    id: 'btop', name: 'btop', category: 'system',
    source: 'apt', package: 'btop',
    description: 'সুন্দর গ্রাফসহ সিস্টেমের অবস্থা দেখার টুল।',
    keywords: ['btop', 'cpu', 'memory', 'monitor'],
  },
  {
    id: 'neofetch', name: 'Neofetch', category: 'system',
    source: 'apt', package: 'neofetch',
    description: 'টার্মিনালে সিস্টেমের তথ্য সুন্দর করে দেখায়।',
    keywords: ['neofetch', 'system', 'info', 'তথ্য'],
  },
  {
    id: 'timeshift', name: 'Timeshift', category: 'system',
    source: 'apt', package: 'timeshift',
    description: 'সিস্টেমের ব্যাকআপ রেখে আগের অবস্থায় ফেরার টুল।',
    note: 'Linux Mint-এ এটি আগেই বসানো থাকে।',
    keywords: ['timeshift', 'backup', 'restore', 'ব্যাকআপ'],
  },
  {
    id: 'bleachbit', name: 'BleachBit', category: 'system',
    source: 'apt', package: 'bleachbit',
    description: 'অপ্রয়োজনীয় ফাইল মুছে জায়গা খালি করার টুল।',
    note: 'কী মুছছেন দেখে নিন; দরকারি ফাইলও মুছে যেতে পারে।',
    keywords: ['bleachbit', 'clean', 'cache', 'পরিষ্কার'],
  },
  {
    id: 'synaptic', name: 'Synaptic', category: 'system',
    source: 'apt', package: 'synaptic',
    description: 'সফটওয়্যার প্যাকেজ খোঁজা ও বসানোর পুরনো নির্ভরযোগ্য টুল।',
    keywords: ['synaptic', 'package', 'apt', 'প্যাকেজ'],
  },
  {
    id: 'flatseal', name: 'Flatseal', category: 'system',
    source: 'flatpak', package: 'com.github.tchx84.Flatseal',
    description: 'Flatpak অ্যাপগুলোর অনুমতি নিয়ন্ত্রণের টুল।',
    keywords: ['flatseal', 'flatpak', 'permission', 'অনুমতি'],
  },
  {
    id: 'tmux', name: 'tmux', category: 'system',
    source: 'apt', package: 'tmux',
    description: 'এক টার্মিনালে অনেক কাজ একসাথে চালানোর টুল।',
    keywords: ['tmux', 'terminal', 'টার্মিনাল'],
  },

  // ---- নিরাপত্তা ও ব্যাকআপ ------------------------------------------------
  {
    id: 'keepassxc', name: 'KeePassXC', category: 'security',
    source: 'apt', package: 'keepassxc',
    description: 'সব পাসওয়ার্ড নিরাপদে এক জায়গায় রাখার টুল।',
    keywords: ['keepassxc', 'password', 'পাসওয়ার্ড'],
  },
  {
    id: 'bitwarden', name: 'Bitwarden', category: 'security',
    source: 'flatpak', package: 'com.bitwarden.desktop',
    description: 'অনলাইনে মিলিয়ে রাখা পাসওয়ার্ড ম্যানেজার।',
    keywords: ['bitwarden', 'password', 'পাসওয়ার্ড'],
  },
  {
    id: 'clamtk', name: 'ClamTk (Antivirus)', category: 'security',
    source: 'apt', package: 'clamtk',
    description: 'ভাইরাস খোঁজার অ্যান্টিভাইরাস স্ক্যানার।',
    keywords: ['clamtk', 'clamav', 'antivirus', 'virus', 'ভাইরাস'],
  },
  {
    id: 'gufw', name: 'Gufw (Firewall)', category: 'security',
    source: 'apt', package: 'gufw',
    description: 'ফায়ারওয়াল সহজে চালু ও বন্ধ করার টুল।',
    keywords: ['gufw', 'ufw', 'firewall', 'ফায়ারওয়াল'],
  },

  // ---- খেলা ও মজা --------------------------------------------------------
  {
    id: 'steam', name: 'Steam', category: 'games',
    source: 'flatpak', package: 'com.valvesoftware.Steam',
    description: 'গেম কেনা ও খেলার সবচেয়ে বড় প্ল্যাটফর্ম।',
    note: 'ডাউনলোড বড়; গেমের জন্য অনেক জায়গা লাগে।',
    keywords: ['steam', 'game', 'গেম'],
  },
  {
    id: 'lutris', name: 'Lutris', category: 'games',
    source: 'flatpak', package: 'net.lutris.Lutris',
    description: 'Linux-এ নানা গেম বসানো ও চালানোর টুল।',
    keywords: ['lutris', 'game', 'wine', 'গেম'],
  },
  {
    id: 'supertuxkart', name: 'SuperTuxKart', category: 'games',
    source: 'apt', package: 'supertuxkart',
    description: 'মজার কার্ট রেসিং গেম।',
    keywords: ['supertuxkart', 'game', 'racing', 'গেম'],
  },
];

module.exports = { CATEGORIES, CATALOG };
