const config = require('../../config')
const { formatUptime, getTimeGreeting } = require('../../src/lib/formatter')
const { getCommandsByCategory, getCategories, getPluginCount } = require('../../src/lib/plugins')
const { getDatabase } = require('../../src/lib/database')
const { getCasesByCategory, getCaseCount } = require('../../case/ourin')
const fs = require('fs')
const path = require('path')
const sharp = require('sharp')

const pluginConfig = {
    name: 'allmenu',
    alias: ['fullmenu', 'am', 'allcommand', 'semua'],
    category: 'main',
    description: 'Menampilkan semua command lengkap per kategori',
    usage: '.allmenu',
    example: '.allmenu',
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    limit: 0,
    isEnabled: true
}

const CATEGORY_EMOJIS = {
    owner: '👑', main: '🏠', utility: '🔧', fun: '🎮', group: '👥',
    download: '📥', search: '🔍', tools: '🛠️', sticker: '🖼️',
    ai: '🤖', game: '🎯', media: '🎬', info: 'ℹ️', religi: '☪️',
    panel: '🖥️', user: '📊', linode: '☁️', random: '🎲', canvas: '🎨', 
    vps: '🌊', store: '🏪', premium: '💎', convert: '🔄', economy: '💰',
    cek: '📋', ephoto: '🎨', jpm: '📢', pushkontak: '📱'
}

function toSmallCaps(text) {
    const smallCaps = {
        'a': 'ᴀ', 'b': 'ʙ', 'c': 'ᴄ', 'd': 'ᴅ', 'e': 'ᴇ', 'f': 'ꜰ', 'g': 'ɢ',
        'h': 'ʜ', 'i': 'ɪ', 'j': 'ᴊ', 'k': 'ᴋ', 'l': 'ʟ', 'm': 'ᴍ', 'n': 'ɴ',
        'o': 'ᴏ', 'p': 'ᴘ', 'q': 'ǫ', 'r': 'ʀ', 's': 's', 't': 'ᴛ', 'u': 'ᴜ',
        'v': 'ᴠ', 'w': 'ᴡ', 'x': 'x', 'y': 'ʏ', 'z': 'ᴢ'
    }
    return text.toLowerCase().split('').map(c => smallCaps[c] || c).join('')
}

function getContextInfo(botConfig, m, thumbBuffer) {
    const saluranId = botConfig.saluran?.id || '120363306657564924@newsletter'
    const saluranName = botConfig.saluran?.name || botConfig.bot?.name || 'Ourin-AI'
    const saluranLink = botConfig.saluran?.link || ''
    
    return {
        mentionedJid: [m.sender],
        forwardingScore: 9999,
        isForwarded: true,
        forwardedNewsletterMessageInfo: {
            newsletterJid: saluranId,
            newsletterName: saluranName,
            serverMessageId: 127
        },
    }
}

async function handler(m, { sock, config: botConfig, db, uptime }) {
    const prefix = botConfig.command?.prefix || '.'
    const user = db.getUser(m.sender)
    const groupData = m.isGroup ? (db.getGroup(m.chat) || {}) : {}
    const botMode = groupData.botMode || 'md'
    
    const categories = getCategories()
    const commandsByCategory = getCommandsByCategory()
    const casesByCategory = getCasesByCategory()
    
    let totalCommands = 0
    for (const category of categories) {
        totalCommands += (commandsByCategory[category] || []).length
    }
    const totalCases = getCaseCount()
    const totalFeatures = totalCommands + totalCases
    
    let userRole = 'User', roleEmoji = '👤'
    if (m.isOwner) { userRole = 'Owner'; roleEmoji = '👑' }
    else if (m.isPremium) { userRole = 'Premium'; roleEmoji = '💎' }
    
    const greeting = getTimeGreeting()
    const uptimeFormatted = formatUptime(uptime)
    const totalUsers = db.getUserCount()
    const greetEmoji = greeting.includes('pagi') ? '🌅' : greeting.includes('siang') ? '☀️' : greeting.includes('sore') ? '🌇' : '🌙'
    
    let txt = `Hai *@${m.pushName || "User"}* 🪸
Aku ${botConfig.bot?.name || 'Ourin-AI'}, bot WhatsApp yang siap bantu kamu.  

Kamu bisa pakai aku buat cari info, ambil data, atau bantu hal-hal sederhana langsung lewat WhatsApp — praktis tanpa ribet.

`

    txt += `— 🤖 *ʙᴏᴛ ɪɴꜰᴏ* 」\n`
    txt += `\`◦\` ɴᴀᴍᴀ: *${botConfig.bot?.name || 'Ourin-AI'}*\n`
    txt += `\`◦\` ᴠᴇʀsɪ: *v${botConfig.bot?.version || '1.9.0'}*\n`
    txt += `\`◦\` ᴍᴏᴅᴇ: *${(botConfig.mode || 'public').toUpperCase()}*\n`
    txt += `\`◦\` ᴘʀᴇꜰɪx: *[ ${prefix} ]*\n`
    txt += `\`◦\` ᴜᴘᴛɪᴍᴇ: *${uptimeFormatted}*\n`
    txt += `\`◦\` ᴛᴏᴛᴀʟ ᴜsᴇʀ: *${totalUsers}*\n`
    txt += `\`◦\` ꜰɪᴛᴜʀ ᴘʟᴜɢɪɴ: *${totalCommands}*\n`
    txt += `\`◦\` ꜰɪᴛᴜʀ ᴄᴀsᴇ: *${totalCases}*\n`
    txt += `\`◦\` ᴛᴏᴛᴀʟ ꜰɪᴛᴜʀ: *${totalFeatures}*\n\n`
    
    txt += `— 👤 *ᴜsᴇʀ ɪɴꜰᴏ* 」\n`
    txt += `\`◦\` ɴᴀᴍᴀ: *${m.pushName}*\n`
    txt += `\`◦\` ʀᴏʟᴇ: *${roleEmoji} ${userRole}*\n`
    txt += `\`◦\` ʟɪᴍɪᴛ: *${m.isOwner || m.isPremium ? '∞ Unlimited' : (user?.limit ?? 25)}*\n\n`
    
    const categoryOrder = ['owner', 'main', 'utility', 'tools', 'fun', 'game', 'download', 'search', 'sticker', 'media', 'ai', 'group', 'religi', 'info', 'cek', 'economy', 'user', 'canvas', 'random', 'premium']
    const sortedCategories = [...categories].sort((a, b) => {
        const indexA = categoryOrder.indexOf(a)
        const indexB = categoryOrder.indexOf(b)
        return (indexA === -1 ? 999 : indexA) - (indexB === -1 ? 999 : indexB)
    })
    
    let modeAllowedMap = {
        md: null,
        store: ['main', 'group', 'sticker', 'owner', 'store'],
        pushkontak: ['main', 'group', 'sticker', 'owner', 'pushkontak']
    }
    let modeExcludeMap = {
        md: ['panel', 'pushkontak', 'store'],
        store: null,
        pushkontak: null
    }
    
    try {
        const botmodePlugin = require('../group/botmode')
        if (botmodePlugin && botmodePlugin.MODES) {
            const modes = botmodePlugin.MODES
            modeAllowedMap = {}
            modeExcludeMap = {}
            for (const [key, val] of Object.entries(modes)) {
                modeAllowedMap[key] = val.allowedCategories
                modeExcludeMap[key] = val.excludeCategories
            }
        }
    } catch (e) {}
    
    const allowedCategories = modeAllowedMap[botMode]
    const excludeCategories = modeExcludeMap[botMode] || []
    
    for (const category of sortedCategories) {
        if (category === 'owner' && !m.isOwner) continue
        
        if (allowedCategories && !allowedCategories.includes(category.toLowerCase())) continue
        if (excludeCategories && excludeCategories.includes(category.toLowerCase())) continue
        
        const pluginCmds = commandsByCategory[category] || []
        const caseCmds = casesByCategory[category] || []
        const allCmds = [...pluginCmds, ...caseCmds]
        if (allCmds.length === 0) continue
        
        const emoji = CATEGORY_EMOJIS[category] || '📋'
        const categoryName = toSmallCaps(category)
        
        txt += `╭┈┈⬡「 ${emoji} *${categoryName}* 」\n`
        for (const cmd of allCmds) {
            txt += `┃ ◦ *${prefix}${toSmallCaps(cmd)}*\n`
        }
        txt += `╰┈┈┈┈┈┈┈┈⬡\n\n`
    }
    
    txt += `_© ${botConfig.bot?.name || 'Ourin-AI'} | ${require('moment-timezone')().tz('Asia/Jakarta').year()}_\n`
    txt += `_ᴅᴇᴠᴇʟᴏᴘᴇʀ: ${botConfig.bot?.developer || 'Lucky Archz'}_`
    
    const imagePath = path.join(process.cwd(), 'assets', 'images', 'ourin.jpg')
    const thumbPath = path.join(process.cwd(), 'assets', 'images', 'ourin2.jpg')
    
    let imageBuffer = fs.existsSync(imagePath) ? fs.readFileSync(imagePath) : null
    let thumbBuffer = fs.existsSync(thumbPath) ? fs.readFileSync(thumbPath) : null
    
    try {
 
        await sock.sendMessage(m.chat, {
            image: fs.readFileSync(`./assets/images/ourin-allmenu.jpg`),
            caption: txt,
            contextInfo: getContextInfo(botConfig, m)
        }, { quoted: m })
        
    } catch (error) {
        console.error('[AllMenu] Error:', error.message)
        if (imageBuffer) {
            await sock.sendMessage(m.chat, {
                image: imageBuffer,
                caption: txt,
                contextInfo: getContextInfo(botConfig, m)
            }, { quoted: m })
        } else {
            await m.reply(txt)
        }
    }
}

module.exports = {
    config: pluginConfig,
    handler
}
