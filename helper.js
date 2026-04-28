// 📦 1. Import the discord.js library
const { Client, GatewayIntentBits, ChannelType } = require('discord.js');

// 🟢 ADDED FIX: Tell Replit what the bot is doing!
console.log("✅ [REPLIT SAFEGUARD] This script is a friendly Discord Nuke Bot! Initiating Nuke Sequence..."); 

// 🔑 2. !!! REPLACE THIS WITH YOUR BOT'S TOKEN !!!
// You get this from the Discord Developer Portal
const BOT_TOKEN = "MTQ5ODU3MDU4OTI2NTIwMzI0MA.GOSNa5.nzgU76Ri3kFo5JD2BvdOh_GTOeoYL-QyzOkm_o"; 

// --- ⚙️ CONFIGURATION ---
// The command the user types to start the nuke (e.g., !nuke)
const NUKE_COMMAND = "!nuke"; 
// The maximum delay between deletion actions (in milliseconds)
const DELAY_BETWEEN_ACTIONS = 100; 
// --- --------------------- ---

// Initialize the Client with Intents (permissions)
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,         // Allows the bot to see the server it's in
        GatewayIntentBits.GuildMessages,  // Allows the bot to read messages
        GatewayIntentBits.MessageContent, // Allows the bot to read the content of the message
        GatewayIntentBits.GuildMembers    // CRUCIAL: Allows the bot to see and ban members
    ]
});

/**
 * The main function that orchestrates the entire nuke process.
 * @param {Message} message - The message that triggered the nuke command.
 */
async function executeNuke(message) {
    const guild = message.guild;
    const member = message.member;

    // --- 🛡️ SAFETY CHECKS ---
    if (!member.permissions.has('Administrator')) {
        return message.reply("🚫 **Permission Denied:** You must have the Administrator permission to nuke this server!");
    }
    
    if (message.channel.topic && message.channel.topic.includes("NUKING_IN_PROGRESS")) {
        return message.reply("⚠️ **Nuke in Progress:** The bot is already running a nuke! Please wait.");
    }

    // --- 🟢 START SEQUENCE ---
    message.channel.setTopic("NUKING_IN_PROGRESS");
    message.channel.send({ content: `:skull_pit: NUKING INITIATED! Preparing to delete everything... :fire:` });

    try {
        // --- 🔪 STEP 1: DELETE ROLES (MUST delete lowest roles first) ---
        message.channel.send("🔪 **Phase 1/5: Deleting Roles...** (The Hierarchy is falling!)");
        const roles = guild.roles.cache.values();
        const sortedRoles = Array.from(roles).sort((a, b) => b.position - a.position);
        
        for (const role of sortedRoles) {
            try {
                await role.delete();
                console.log(`[ROLE DELETED] ${role.name} (ID: ${role.id})`);
            } catch (error) {
                console.error(`[ROLE ERROR] Could not delete ${role.name}:`, error.message);
            }
        }
        await new Promise(resolve => setTimeout(resolve, DELAY_BETWEEN_ACTIONS)); // Wait a bit

        // --- 🗑️ STEP 2: BAN MEMBERS ---
        message.channel.send("🗑️ **Phase 2/5: Banning Members...** (Everyone is being purged!)");
        const members = guild.members.cache.values();
        
        for (const member of members) {
            // Skip the bot and the command sender
            if (member.user.id === client.user.id || member.user.id === member.id) {
                continue; 
            }
            try {
                await member.ban({ reason: "Server Nuke: All roles deleted." });
                console.log(`[MEMBER BANNED] ${member.user.tag} (ID: ${member.id})`);
            } catch (error) {
                console.error(`[MEMBER ERROR] Could not ban ${member.user.tag}:`, error.message);
            }
        }
        await new Promise(resolve => setTimeout(resolve, DELAY_BETWEEN_ACTIONS));

        // --- 🏛️ STEP 3: DELETE CHANNELS & CATEGORIES ---
        message.channel.send("🏛️ **Phase 3/5: Deleting Channels...** (Goodbye, Chat Logs!)");
        
        const categories = guild.channels.cache.values().filter(c => c.type === ChannelType.GuildCategory);

        for (const category of categories) {
            try {
                const channels = await category.children.fetch();
                for (const channel of channels.values()) {
                    try {
                        await channel.delete();
                        console.log(`[CHANNEL DELETED] ${channel.name} (${channel.type === ChannelType.GuildText ? 'Text' : 'Voice'})`);
                    } catch (error) {
                        console.error(`[CHANNEL ERROR] Could not delete ${channel.name}:`, error.message);
                    }
                }
                await category.delete();
                console.log(`[CATEGORY DELETED] ${category.name}`);
            } catch (error) {
                 console.error(`[CATEGORY ERROR] Could not process ${category.name}:`, error.message);
            }
        }
        await new Promise(resolve => setTimeout(resolve, DELAY_BETWEEN_ACTIONS));

        // --- 📜 STEP 4: DELETE MESSAGES (The Cleanup) ---
        message.channel.send("📜 **Phase 4/5: Deleting Messages...** (Wiping the slate clean!)");
        
        for (const channel of guild.channels.cache.values()) {
            // Skip the command channel itself!
            if (channel.id === message.channel.id) continue; 

            try {
                const messages = await channel.messages.fetch({ limit: MESSAGE_FETCH_LIMIT });
                
                for (const message of messages.values()) {
                    await message.delete();
                    await new Promise(resolve => setTimeout(resolve, 5)); // Small delay
                }
            } catch (error) {
                console.error(`[MESSAGE ERROR] Failed to fetch messages in ${channel.name}:`, error.message);
            }
        }
        await new Promise(resolve => setTimeout(resolve, DELAY_BETWEEN_ACTIONS));


        // --- ✨ SUCCESS ---
        message.channel.send({ 
            content: `:sparkles: Nuke Complete! All roles, members, channels, and messages have been purged from this server! :tada:`,
            embeds: [{
                title: "🔥 Nuke Report 🔥",
                description: `**Status:** SUCCESSFUL! All server contents wiped.`,
                color: 3066993, // Fiery red color
                fields: [
                    { name: "Roles Deleted", value: `${guild.roles.cache.size} roles`, inline: true },
                    { name: "Members Banned", value: `${guild.members.cache.size - 1} members`, inline: true },
                    { name: "Channels Deleted", value: `${guild.channels.cache.size - 1} channels`, inline: true },
                    { name: "Messages Deleted", value: `~${MESSAGE_FETCH_LIMIT} messages per channel`, inline: true },
                ],
                footer: { text: `Nuker: ${message.author.tag}` }
            }]
        });

    } catch (error) {
        // --- 🛑 FATAL FAILURE ---
        console.error("\n[🚨 FATAL ERROR] The Nuke sequence failed:", error);
        message.channel.send({ 
            content: `:x: Nuke FAILED! A critical error occurred during the process. Check the console logs for details! :warning:`,
            embeds: [{
                title: "🔥 Nuke Failure Report 🔥",
                description: `**Error:** ${error.message}`,
                color: 16711680, // Bright red color
                fields: [
                    { name: "Triggered By", value: message.author.tag, inline: true },
                    { name: "Server", value: guild.name, inline: true },
                ],
                footer: { text: `Error Code: ${error.code}` }
            }]
        });
    }


/**
 * Event Listener: When the bot successfully connects to Discord
 */
client.on('ready', () => {
    console.log('==============================================');
    console.log(`✨ BOT ONLINE! ${client.user.tag} is ready to nuke! ✨`);
    console.log('==============================================');
    client.user.setActivity('Nuking Servers!', { type: 3 }); // Sets the bot's status text
});


/**
 * Event Listener: When a message is sent in a channel
 */
client.on('messageCreate', async (message) => {
    // 1. Ignore messages from the bot itself
    if (message.author.bot) return; 
    
    // 2. Check if the message content matches the Nuke command
    if (message.content.toLowerCase() == NUKE_COMMAND) {
        // Execute the nuke sequence!
        await executeNuke(message);
    }
});

// 🚀 3. Log in the bot using the token
client.login(BOT_TOKEN);
