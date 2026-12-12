module.exports = {
  "catalogCategories": {
    "editors": "代码编辑器和 IDE",
    "languages": "编程语言和运行时",
    "database": "数据库",
    "devops": "DevOps 和服务器",
    "api": "API 和网络工具",
    "design": "设计和图片",
    "office": "办公和文档",
    "internet": "互联网和通讯",
    "media": "媒体和视频",
    "system": "系统工具",
    "security": "安全和备份",
    "games": "游戏和娱乐"
  },
  "catalog": {
    "vscode": {
      "description": "最受欢迎的代码编辑器；几乎可以编写所有语言的代码。"
    },
    "intellij-idea-community": {
      "description": "用于开发 Java 和 Kotlin 程序的强大 IDE。",
      "note": "下载文件较大。"
    },
    "pycharm-community": {
      "description": "专为编写和运行 Python 代码而打造的 IDE。",
      "note": "下载文件较大。"
    },
    "android-studio": {
      "description": "开发 Android 手机应用的官方工具。",
      "note": "下载非常大，也需要较多磁盘空间。"
    },
    "sublime-text": {
      "description": "轻量、快速的代码编辑器。"
    },
    "neovim": {
      "description": "在终端中运行的现代、快速代码编辑器。"
    },
    "vim": {
      "description": "终端的经典代码编辑器，几乎所有服务器上都有。"
    },
    "emacs": {
      "description": "从写代码到记笔记——功能很多的经典强大编辑器。"
    },
    "geany": {
      "description": "轻量、简单的代码编辑器，适合新手。"
    },
    "kate": {
      "description": "KDE 美观、强大的文本和代码编辑器。"
    },
    "zed": {
      "description": "速度非常快的新一代代码编辑器。"
    },
    "eclipse": {
      "description": "开发 Java 程序的经典、知名 IDE。",
      "note": "下载文件较大。"
    },
    "git": {
      "description": "用于保存代码历史和团队协作的版本控制工具。"
    },
    "nodejs": {
      "description": "用 JavaScript 运行服务器和 Web 应用的运行时。",
      "note": "这里的版本可能有点旧；需要新版本时请用 nvm 安装。"
    },
    "python3-pip": {
      "description": "安装 Python 软件包的 pip；再安装 venv 就可以创建独立环境。"
    },
    "python3-venv": {
      "description": "创建独立 Python 虚拟环境的工具。"
    },
    "openjdk-21": {
      "description": "开发和运行 Java 程序的工具包（JDK 21）。"
    },
    "golang": {
      "description": "用 Go 语言开发程序的编译器和工具。"
    },
    "rust-cargo": {
      "description": "Rust 语言的软件包管理器；同时也会安装 Rust 编译器。"
    },
    "php": {
      "description": "开发网站的流行语言 PHP。"
    },
    "ruby": {
      "description": "Ruby 语言及其所有必要工具，一并安装。"
    },
    "dotnet-sdk": {
      "description": "开发 C# 和 .NET 应用的 SDK（版本 8）。",
      "note": "下载文件较大。"
    },
    "build-essential": {
      "description": "编译 C 和 C++ 程序的核心工具，一并安装。"
    },
    "cmake": {
      "description": "构建大型 C 和 C++ 项目的工具。"
    },
    "sqlite3-cli": {
      "description": "从终端使用 SQLite 数据库的工具。"
    },
    "postgresql": {
      "description": "强大、流行的数据库服务器。",
      "note": "安装后服务会自动启动。"
    },
    "mariadb": {
      "description": "可以代替 MySQL 使用的数据库服务器。",
      "note": "第一次使用时需要设置 root 密码。"
    },
    "redis": {
      "description": "在内存中运行的快速缓存和数据存储。"
    },
    "dbeaver": {
      "description": "查看和使用各种数据库的图形工具。"
    },
    "sqlitebrowser": {
      "description": "打开、查看和修改 SQLite 数据库文件的简单工具。"
    },
    "mongodb-compass": {
      "description": "查看和搜索 MongoDB 数据库的图形工具。",
      "note": "MongoDB 服务器需要单独安装；这只是查看工具。"
    },
    "docker": {
      "description": "在容器中运行应用的流行工具。",
      "note": "要不用 sudo 运行，需要把自己加入 docker 组，然后注销并重新登录。"
    },
    "docker-compose": {
      "description": "同时运行多个容器的 Compose 插件。"
    },
    "nginx": {
      "description": "运行网站的快速、轻量 Web 服务器。"
    },
    "apache": {
      "description": "广泛使用的 Web 服务器。"
    },
    "virtualbox": {
      "description": "在电脑里面运行另一台电脑（虚拟机）的工具。",
      "note": "安装后可能需要重启电脑。"
    },
    "ansible": {
      "description": "同时配置和管理多台服务器的自动化工具。"
    },
    "openssh-server": {
      "description": "让其他电脑登录这台电脑的 SSH 服务器。",
      "note": "为了安全，请使用强密码或 SSH 密钥。"
    },
    "podman": {
      "description": "类似 Docker 的容器工具，不用 root 也能运行。"
    },
    "postman": {
      "description": "测试 API 最受欢迎的工具。"
    },
    "insomnia": {
      "description": "轻量、美观的 API 测试工具。"
    },
    "filezilla": {
      "description": "通过 FTP 向服务器发送和接收文件的工具。"
    },
    "wireshark": {
      "description": "查看网络中来往数据的工具。",
      "note": "安装时会询问抓包权限；选是的话，普通用户也能捕获数据包。"
    },
    "qbittorrent": {
      "description": "下载种子文件的工具，没有广告。"
    },
    "curl": {
      "description": "从终端向网址发送请求的工具。"
    },
    "httpie": {
      "description": "从终端轻松测试 API 的工具。"
    },
    "gimp": {
      "description": "免费、强大的图片编辑工具，可以代替 Photoshop。"
    },
    "inkscape": {
      "description": "绘制标志和矢量图片的工具。"
    },
    "blender": {
      "description": "制作 3D 模型、动画和视频的工具。",
      "note": "下载较大；有好的显卡会更方便。"
    },
    "krita": {
      "description": "专为数字绘画打造的工具。"
    },
    "darktable": {
      "description": "编辑相机 RAW 照片的工具。"
    },
    "scribus": {
      "description": "排版书籍、传单和海报的工具。"
    },
    "libreoffice": {
      "description": "可以免费代替 Word、Excel、PowerPoint 的办公套件。",
      "note": "Linux Mint 中已经预装。"
    },
    "thunderbird": {
      "description": "阅读和发送电子邮件的工具。",
      "note": "Linux Mint 中已经预装。"
    },
    "onlyoffice": {
      "description": "与 Microsoft Office 文件兼容性很好的办公套件。"
    },
    "obsidian": {
      "description": "记笔记并把笔记互相连接起来的流行工具。"
    },
    "joplin": {
      "description": "记笔记的工具，可以与手机同步。"
    },
    "zotero": {
      "description": "整理研究书籍和论文的工具。"
    },
    "calibre": {
      "description": "阅读和整理电子书的工具。"
    },
    "google-chrome": {
      "description": "Google 流行的网页浏览器。"
    },
    "brave": {
      "description": "能拦截广告的快速浏览器。"
    },
    "telegram": {
      "description": "Telegram 消息的桌面应用。"
    },
    "discord": {
      "description": "与朋友和社区聊天、语音通话的应用。"
    },
    "zoom": {
      "description": "视频会议应用。"
    },
    "slack": {
      "description": "办公室团队聊天应用。"
    },
    "signal": {
      "description": "发送安全、私密消息的应用。"
    },
    "spotify": {
      "description": "听音乐的流行应用。"
    },
    "vlc": {
      "description": "几乎能播放所有类型视频和音乐的播放器。",
      "note": "Linux Mint 中已经预装。"
    },
    "obs-studio": {
      "description": "录屏和直播的工具。"
    },
    "audacity": {
      "description": "录制和编辑声音的工具。"
    },
    "kdenlive": {
      "description": "强大的视频编辑工具。",
      "note": "下载文件较大。"
    },
    "handbrake": {
      "description": "转换视频格式和大小的工具。"
    },
    "shotcut": {
      "description": "简单易用的视频编辑工具。"
    },
    "mpv": {
      "description": "轻量、快速的视频播放器。"
    },
    "gparted": {
      "description": "创建和修改磁盘分区的工具。",
      "note": "请小心使用；操作错误可能删除数据。"
    },
    "htop": {
      "description": "在终端中查看 CPU 和内存使用情况的工具。"
    },
    "btop": {
      "description": "用漂亮图表查看系统状态的工具。"
    },
    "neofetch": {
      "description": "在终端中美观地显示系统信息。"
    },
    "timeshift": {
      "description": "备份系统并回到之前状态的工具。",
      "note": "Linux Mint 中已经预装。"
    },
    "bleachbit": {
      "description": "删除不必要文件、释放空间的工具。",
      "note": "请看清要删除什么；重要文件也可能被删除。"
    },
    "synaptic": {
      "description": "搜索和安装软件包的经典可靠工具。"
    },
    "flatseal": {
      "description": "控制 Flatpak 应用权限的工具。"
    },
    "tmux": {
      "description": "在一个终端中同时进行多项工作的工具。"
    },
    "keepassxc": {
      "description": "把所有密码安全地保存在一个地方的工具。"
    },
    "bitwarden": {
      "description": "可在线同步的密码管理器。"
    },
    "clamtk": {
      "description": "查找病毒的杀毒扫描工具。"
    },
    "gufw": {
      "description": "轻松开启和关闭防火墙的工具。"
    },
    "steam": {
      "description": "购买和玩游戏的最大平台。",
      "note": "下载较大；游戏需要很多空间。"
    },
    "lutris": {
      "description": "在 Linux 上安装和运行各种游戏的工具。"
    },
    "supertuxkart": {
      "description": "有趣的卡丁车竞速游戏。"
    }
  },
  "commandCategories": {
    "files": "文件和文件夹",
    "disk": "磁盘和空间",
    "system": "系统信息",
    "process": "进程和正在运行的应用",
    "network": "网络和互联网",
    "package": "安装和移除应用 (apt/Flatpak)",
    "user": "用户和权限",
    "text": "文本和搜索",
    "archive": "压缩和归档",
    "git": "Git",
    "docker": "Docker",
    "service": "服务和日志",
    "hardware": "硬件",
    "shortcuts": "键盘快捷键和技巧"
  },
  "commands": {
    "ls": {
      "meaning": "显示这个文件夹里有哪些文件和文件夹。"
    },
    "ls -la": {
      "meaning": "显示包括隐藏文件在内的所有文件的详细列表。"
    },
    "cd": {
      "meaning": "进入另一个文件夹。"
    },
    "cd ..": {
      "meaning": "回到上一级文件夹。"
    },
    "cd ~": {
      "meaning": "直接回到自己的主文件夹。"
    },
    "pwd": {
      "meaning": "显示你现在所在文件夹的完整地址。"
    },
    "mkdir": {
      "meaning": "创建一个新文件夹。"
    },
    "mkdir -p": {
      "meaning": "一次创建多层嵌套的文件夹。"
    },
    "touch": {
      "meaning": "创建一个空的新文件。"
    },
    "cp": {
      "meaning": "把一个文件的副本放到其他地方。"
    },
    "cp -r": {
      "meaning": "复制整个文件夹，包括里面的全部内容。"
    },
    "mv": {
      "meaning": "移动文件，或者给文件改名。"
    },
    "rm": {
      "meaning": "永久删除一个文件。",
      "warning": "不会进入 Trash，文件会被彻底删除，很难恢复。"
    },
    "rm -rf": {
      "meaning": "强制删除整个文件夹，包括里面的全部内容。",
      "warning": "如果用错文件夹，很多文件会一次永久消失，所以请仔细检查路径。"
    },
    "rmdir": {
      "meaning": "只删除空文件夹。"
    },
    "cat": {
      "meaning": "在终端中显示文件里面的文字。"
    },
    "less": {
      "meaning": "让你翻页慢慢读大文件，按 q 退出。"
    },
    "head": {
      "meaning": "显示文件开头的几行。"
    },
    "tail": {
      "meaning": "显示文件最后的几行。"
    },
    "tail -f": {
      "meaning": "日志文件一有新行，就立刻持续显示。"
    },
    "nano": {
      "meaning": "打开一个编辑器，在终端里轻松编写和修改文件。"
    },
    "xdg-open": {
      "meaning": "用文件或文件夹原本的应用打开它。"
    },
    "find": {
      "meaning": "按名称或类型在文件夹里找出文件。"
    },
    "locate": {
      "meaning": "从事先建好的列表中快速找出文件地址。"
    },
    "tree": {
      "meaning": "像树一样排列显示文件夹和文件的结构，需要时可能要先安装。"
    },
    "du -h": {
      "meaning": "用易读的单位显示每个文件夹占了多少空间。"
    },
    "du -sh": {
      "meaning": "在一行中显示一个文件夹的总大小。"
    },
    "file": {
      "meaning": "告诉你文件到底是什么类型。"
    },
    "stat": {
      "meaning": "显示文件的大小、日期等详细信息。"
    },
    "ln -s": {
      "meaning": "创建文件或文件夹的快捷方式链接。"
    },
    "echo": {
      "meaning": "把文字打印到终端，或帮助把文字写入文件。"
    },
    "clear": {
      "meaning": "清空终端屏幕。"
    },
    "history": {
      "meaning": "显示以前输入过的命令列表。"
    },
    "man": {
      "meaning": "打开某个命令的完整说明书。"
    },
    "--help": {
      "meaning": "放在命令后面时，显示该命令的简短帮助。"
    },
    "which": {
      "meaning": "显示命令的程序在电脑的什么位置。"
    },
    "alias": {
      "meaning": "给长命令起一个简短的别名。"
    },
    "df -h": {
      "meaning": "显示每个磁盘有多少可用空间、已用多少。"
    },
    "lsblk": {
      "meaning": "列出硬盘、U盘及它们的分区。"
    },
    "blkid": {
      "meaning": "显示磁盘分区的标识号和类型。"
    },
    "mount": {
      "meaning": "把U盘或磁盘分区连接到一个文件夹，以便使用。"
    },
    "umount": {
      "meaning": "安全地卸载已连接的磁盘或U盘。"
    },
    "fdisk -l": {
      "meaning": "显示所有磁盘及其分区的详细列表。"
    },
    "mkfs": {
      "meaning": "格式化磁盘分区，创建新的文件系统。",
      "warning": "格式化会删除该分区的全部文件，选错磁盘会造成重大损失。"
    },
    "dd": {
      "meaning": "把磁盘或文件的原样副本写入另一块磁盘，例如制作可启动U盘。",
      "warning": "写到错误的磁盘会删除该磁盘的全部数据，所以请反复核对 of= 的地址。"
    },
    "fsck": {
      "meaning": "检查并修复磁盘文件系统中的错误。",
      "warning": "不要在正在运行的系统磁盘上运行；先卸载磁盘，再进行检查。"
    },
    "sync": {
      "meaning": "把还留在内存中的写入完成到磁盘上。"
    },
    "uname -a": {
      "meaning": "在一行中显示包括内核在内的系统基本信息。"
    },
    "cat /etc/os-release": {
      "meaning": "显示正在运行的是哪种 Linux 和哪个版本。"
    },
    "hostname": {
      "meaning": "显示这台电脑的名称。"
    },
    "uptime": {
      "meaning": "显示电脑已经开机多久。"
    },
    "date": {
      "meaning": "显示今天的日期和现在的时间。"
    },
    "cal": {
      "meaning": "在终端中显示本月的日历。"
    },
    "whoami": {
      "meaning": "告诉你现在是以哪个用户的身份在操作。"
    },
    "id": {
      "meaning": "显示用户编号以及他属于哪些组。"
    },
    "env": {
      "meaning": "显示系统环境的所有设置列表。"
    },
    "export": {
      "meaning": "把一个设置的值设为对所有程序都有效。"
    },
    "free -h": {
      "meaning": "显示内存用了多少、还剩多少。"
    },
    "dmesg": {
      "meaning": "显示内核消息，有助于查找硬件问题。"
    },
    "inxi": {
      "meaning": "Mint 自带的这个命令会美观地显示整台电脑的信息。"
    },
    "fastfetch": {
      "meaning": "连同标志一起整齐地显示系统信息，需要时可能要先安装。"
    },
    "mintupdate-cli list": {
      "meaning": "显示 Mint 中有哪些更新在等待。"
    },
    "mintupdate-cli upgrade": {
      "meaning": "安装 Mint 中等待的更新。"
    },
    "timeshift --list": {
      "meaning": "显示 Timeshift 中保存的系统备份列表。"
    },
    "reboot": {
      "meaning": "关闭电脑并重新启动。",
      "warning": "未保存的工作会丢失，所以请先保存所有工作。"
    },
    "shutdown": {
      "meaning": "在指定时间或立即关闭电脑。",
      "warning": "未保存的工作会丢失，所以请先保存所有工作。"
    },
    "systemctl suspend": {
      "meaning": "让电脑休眠，工作保持原样。"
    },
    "ps aux": {
      "meaning": "显示所有正在运行的程序列表。"
    },
    "top": {
      "meaning": "实时显示每个程序占用多少 CPU 和内存。"
    },
    "htop": {
      "meaning": "top 的彩色、易用版本，需要时可能要先安装。"
    },
    "kill": {
      "meaning": "按编号关闭一个正在运行的程序。"
    },
    "kill -9": {
      "meaning": "强制立即关闭卡住的程序。",
      "warning": "该程序未保存的工作会丢失，请先尝试普通的 kill。"
    },
    "killall": {
      "meaning": "按名称关闭所有同名的正在运行的程序。",
      "warning": "同名的所有窗口会一起关闭，未保存的工作可能丢失。"
    },
    "pkill": {
      "meaning": "只要名称的一部分匹配，就关闭那个程序。"
    },
    "jobs": {
      "meaning": "显示终端后台正在运行的任务列表。"
    },
    "bg": {
      "meaning": "让暂停的任务在后台继续运行。"
    },
    "fg": {
      "meaning": "把后台任务带到前台显示。"
    },
    "nohup": {
      "meaning": "即使关闭终端，程序也会继续运行。"
    },
    "pstree": {
      "meaning": "像树一样显示哪个程序是由哪个程序启动的。"
    },
    "ping": {
      "meaning": "检查能否到达某个网站或电脑。"
    },
    "ip a": {
      "meaning": "显示网卡和 IP 地址。"
    },
    "ip route": {
      "meaning": "显示网络走哪条路径，以及路由器的地址。"
    },
    "hostname -I": {
      "meaning": "在一行中显示这台电脑的 IP 地址。"
    },
    "ss -tuln": {
      "meaning": "显示哪些端口已打开并在监听。"
    },
    "curl": {
      "meaning": "从网站获取数据并在终端中显示。"
    },
    "wget": {
      "meaning": "从互联网下载文件。"
    },
    "ssh": {
      "meaning": "安全地登录另一台电脑，并在那里运行命令。"
    },
    "scp": {
      "meaning": "通过安全通道向另一台电脑发送或接收文件。"
    },
    "rsync": {
      "meaning": "只发送变化的部分，让两个地方的文件保持一致。"
    },
    "nmcli": {
      "meaning": "从终端查看和更改 Wi-Fi 与网络连接。"
    },
    "dig": {
      "meaning": "查找并显示网站名称背后的 IP 地址。"
    },
    "nslookup": {
      "meaning": "从网站名称得出 IP 地址。"
    },
    "traceroute": {
      "meaning": "显示数据经过哪些路径到达目的地。"
    },
    "ufw status": {
      "meaning": "显示防火墙是否开启以及它的规则。"
    },
    "ifconfig": {
      "meaning": "用旧命令显示网络地址，现在最好使用 ip a。"
    },
    "apt update": {
      "meaning": "重新获取应用商店的列表，不安装任何东西。"
    },
    "apt upgrade": {
      "meaning": "安装已装应用的新版本。"
    },
    "apt install": {
      "meaning": "安装新应用。"
    },
    "apt remove": {
      "meaning": "移除应用，但它的设置会保留。"
    },
    "apt purge": {
      "meaning": "把应用和它的全部设置一起删除。",
      "warning": "应用的设置也会被删除，以后重新安装时需要全部重新设置。"
    },
    "apt autoremove": {
      "meaning": "移除不再需要的多余软件包，释放空间。",
      "warning": "请查看列表；如果要移除重要的东西，请停下来。"
    },
    "apt search": {
      "meaning": "按名称或词语搜索并显示应用。"
    },
    "apt show": {
      "meaning": "显示某个应用的详细信息。"
    },
    "apt list --upgradable": {
      "meaning": "显示哪些应用有了新版本。"
    },
    "dpkg -l": {
      "meaning": "显示所有已安装软件包的列表。"
    },
    "dpkg -i": {
      "meaning": "从下载的 .deb 文件安装应用。"
    },
    "flatpak install": {
      "meaning": "从 Flatpak 安装应用。"
    },
    "flatpak list": {
      "meaning": "显示已安装的 Flatpak 应用列表。"
    },
    "flatpak uninstall": {
      "meaning": "移除 Flatpak 应用。"
    },
    "flatpak update": {
      "meaning": "把 Flatpak 应用更新到新版本。"
    },
    "snap list": {
      "meaning": "显示用 Snap 方式安装的应用列表，Mint 中通常禁用 Snap。"
    },
    "add-apt-repository": {
      "meaning": "把外部的新应用来源添加到系统。",
      "warning": "如果外部来源不可信，坏应用可能进入系统，所以请核实来源后再添加。"
    },
    "sudo": {
      "meaning": "放在命令前面时，该命令会以管理员权限运行，并要求输入密码。",
      "warning": "以管理员权限运行错误命令可能破坏系统，所以请理解后再使用。"
    },
    "su": {
      "meaning": "以其他用户或管理员的身份登录。"
    },
    "passwd": {
      "meaning": "更改自己的密码。"
    },
    "useradd": {
      "meaning": "在电脑上创建新用户。"
    },
    "usermod": {
      "meaning": "更改用户的组或信息。"
    },
    "userdel": {
      "meaning": "从电脑上删除一个用户。",
      "warning": "加上 -r 时，该用户主文件夹中的全部文件也会被删除。"
    },
    "groups": {
      "meaning": "显示你属于哪些组。"
    },
    "chmod": {
      "meaning": "决定谁可以读取、写入或运行文件。"
    },
    "chmod +x": {
      "meaning": "给文件运行权限，例如运行脚本时需要。"
    },
    "chmod 777": {
      "meaning": "把文件的所有权限给所有人。",
      "warning": "所有人都能读取、写入和运行，安全风险会增加；没有必要时不要这样做。"
    },
    "chown": {
      "meaning": "更改文件的所有者。",
      "warning": "更改系统文件的所有者可能破坏系统，只对自己的文件使用。"
    },
    "ls -l": {
      "meaning": "显示包括文件所有者和权限在内的详细列表。"
    },
    "grep": {
      "meaning": "在文件里面搜索词语，并显示那些行。"
    },
    "grep -r": {
      "meaning": "在文件夹的所有文件里面搜索词语。"
    },
    "sed": {
      "meaning": "在文字中查找词语并替换。"
    },
    "awk": {
      "meaning": "按文字的列进行计算和筛选。"
    },
    "sort": {
      "meaning": "把行按字母或数字顺序排列。"
    },
    "wc": {
      "meaning": "数出文件中有多少行、多少词、多少字符并显示。"
    },
    "cut": {
      "meaning": "从每一行中切出指定的部分并显示。"
    },
    "tr": {
      "meaning": "替换文字中的字符，例如把小写字母变成大写。"
    },
    "diff": {
      "meaning": "显示两个文件之间哪里不同。"
    },
    "tee": {
      "meaning": "既把文字显示在屏幕上，也写入文件保存。"
    },
    ">": {
      "meaning": "把命令的结果写入文件，旧内容会被删除。"
    },
    ">>": {
      "meaning": "把命令的结果追加写到文件末尾。"
    },
    "|": {
      "meaning": "把一个命令的结果交给下一个命令处理。"
    },
    "tar -czf": {
      "meaning": "把文件夹压缩整理成 .tar.gz 文件。"
    },
    "tar -xzf": {
      "meaning": "打开 .tar.gz 文件，取出里面的文件。"
    },
    "tar -tf": {
      "meaning": "不打开就显示归档文件里面有什么。"
    },
    "zip": {
      "meaning": "把文件整理压缩成 .zip 文件。"
    },
    "unzip": {
      "meaning": "打开 .zip 文件，取出里面的文件。"
    },
    "gzip": {
      "meaning": "把一个文件压缩成 .gz。"
    },
    "gunzip": {
      "meaning": "打开 .gz 文件，恢复原来的文件。"
    },
    "git init": {
      "meaning": "开始在这个文件夹中保存 Git 历史。"
    },
    "git clone": {
      "meaning": "从互联网下载整个项目。"
    },
    "git status": {
      "meaning": "显示哪些文件变了、处于什么状态。"
    },
    "git add": {
      "meaning": "把变化的文件准备好，等待下一次保存。"
    },
    "git commit": {
      "meaning": "把准备好的变化连同说明一起保存到历史中。"
    },
    "git push": {
      "meaning": "把自己保存的工作发送到互联网上的 GitHub。"
    },
    "git pull": {
      "meaning": "下载 GitHub 上的新工作，并与自己的合并。"
    },
    "git branch": {
      "meaning": "显示工作分支的列表。"
    },
    "git switch": {
      "meaning": "切换到另一个分支并在那里工作。"
    },
    "git merge": {
      "meaning": "把另一个分支的工作合并到这个分支。"
    },
    "git log": {
      "meaning": "显示以前所有保存的历史。"
    },
    "git diff": {
      "meaning": "逐行显示文件中到底改了什么。"
    },
    "git stash": {
      "meaning": "把做到一半的工作先收起来，让文件夹变干净。"
    },
    "git remote -v": {
      "meaning": "显示项目连接着互联网上的哪个地址。"
    },
    "git config": {
      "meaning": "在 Git 中设置自己的名称、电子邮件等。"
    },
    "docker ps": {
      "meaning": "显示正在运行的 Docker 容器列表。"
    },
    "docker images": {
      "meaning": "显示已下载的 Docker 镜像列表。"
    },
    "docker run": {
      "meaning": "从镜像启动新容器。"
    },
    "docker build": {
      "meaning": "从 Dockerfile 创建自己的镜像。"
    },
    "docker stop": {
      "meaning": "停止正在运行的容器。"
    },
    "docker rm": {
      "meaning": "删除已停止的容器。",
      "warning": "容器里面未保存的数据会丢失。"
    },
    "docker rmi": {
      "meaning": "删除 Docker 镜像。",
      "warning": "以后再需要该镜像时，需要重新下载或创建。"
    },
    "docker logs": {
      "meaning": "显示容器里面应用的日志。"
    },
    "docker exec": {
      "meaning": "进入正在运行的容器并运行命令。"
    },
    "docker compose up": {
      "meaning": "一次启动 Compose 文件中的所有服务。"
    },
    "docker compose down": {
      "meaning": "停止并移除 Compose 的所有服务。"
    },
    "docker system prune": {
      "meaning": "删除未使用的容器、镜像和垃圾，释放空间。",
      "warning": "所有未使用的镜像都会被删除，以后需要时要重新下载。"
    },
    "systemctl status": {
      "meaning": "显示某个服务是否在运行以及它的状态。"
    },
    "systemctl start": {
      "meaning": "立即启动某个服务。"
    },
    "systemctl stop": {
      "meaning": "停止正在运行的服务。"
    },
    "systemctl restart": {
      "meaning": "停止服务后重新启动。"
    },
    "systemctl enable": {
      "meaning": "电脑开机时，该服务会自动启动。"
    },
    "systemctl disable": {
      "meaning": "电脑开机时，该服务不再自动启动。"
    },
    "journalctl": {
      "meaning": "显示系统的全部日志消息。"
    },
    "journalctl -f": {
      "meaning": "一有新日志消息，就立刻持续显示。"
    },
    "journalctl -u": {
      "meaning": "只显示某个特定服务的日志。"
    },
    "lscpu": {
      "meaning": "显示处理器的型号和核心信息。"
    },
    "lsusb": {
      "meaning": "显示通过 USB 连接的设备列表。"
    },
    "lspci": {
      "meaning": "显示连接在主板上的部件列表。"
    },
    "sensors": {
      "meaning": "显示处理器温度，需要时可能要安装 lm-sensors。"
    },
    "nvidia-smi": {
      "meaning": "显示 NVIDIA 显卡的状态和温度。"
    },
    "rfkill": {
      "meaning": "显示 Wi-Fi 和蓝牙是关闭还是开启。"
    },
    "Ctrl+Alt+T": {
      "meaning": "打开终端。"
    },
    "Ctrl+C": {
      "meaning": "中途停止正在运行的命令。"
    },
    "Ctrl+Z": {
      "meaning": "暂时停止正在运行的任务并放到后台。"
    },
    "Ctrl+D": {
      "meaning": "退出终端或正在运行的程序。"
    },
    "Ctrl+L": {
      "meaning": "清空终端屏幕。"
    },
    "Tab": {
      "meaning": "自动补全写了一半的命令或文件名。"
    },
    "↑": {
      "meaning": "按向上箭头，之前的命令会再次出现。"
    },
    "Ctrl+R": {
      "meaning": "输入词语搜索并调出以前的命令。"
    },
    "Super": {
      "meaning": "打开 Mint 的主菜单，也可用来搜索应用。"
    },
    "Alt+Tab": {
      "meaning": "在打开的窗口之间切换。"
    },
    "Ctrl+Shift+V": {
      "meaning": "把复制的文字粘贴到终端。"
    },
    "PrtSc": {
      "meaning": "截取整个屏幕的图片；配合 Shift 按时可以选择区域截取。"
    },
    "Ctrl+Alt+Esc": {
      "meaning": "Cinnamon 桌面卡住时，重新启动它。"
    },
    "Alt+F2": {
      "meaning": "让你在小框中输入命令并直接运行。"
    }
  }
};
