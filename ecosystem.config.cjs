module.exports = {
    apps: [
        {
            name: "kca", 
            script: "./server.js",
            node_args: "--env-file=.env",
            watch: false,
            max_memory_restart: "1G",
            env: {
                NODE_ENV: "production",
                PORT: 5502
            }
        }
    ]
};