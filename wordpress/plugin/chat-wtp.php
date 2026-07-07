<?php
/**
 * Plugin Name: Chat WTP
 * Description: Widget de chat con FAQ y asistente IA (Fastify + Ollama).
 * Version: 1.0.0
 * Author: Chat WTP
 * Text Domain: chat-wtp
 */

if (!defined('ABSPATH')) {
    exit;
}

define('CHAT_WTP_VERSION', '1.0.0');
define('CHAT_WTP_PLUGIN_DIR', plugin_dir_path(__FILE__));
define('CHAT_WTP_PLUGIN_URL', plugin_dir_url(__FILE__));

function chat_wtp_get_api_url(): string {
    return (string) get_option('chat_wtp_api_url', 'http://localhost:3001');
}

function chat_wtp_register_settings(): void {
    register_setting('chat_wtp_settings', 'chat_wtp_api_url', [
        'type'              => 'string',
        'sanitize_callback' => 'esc_url_raw',
        'default'           => 'http://localhost:3001',
    ]);

    add_settings_section(
        'chat_wtp_main',
        __('Configuración del chat', 'chat-wtp'),
        function (): void {
            echo '<p>' . esc_html__('Configura la URL del backend Fastify.', 'chat-wtp') . '</p>';
        },
        'chat-wtp'
    );

    add_settings_field(
        'chat_wtp_api_url',
        __('URL del API', 'chat-wtp'),
        function (): void {
            $value = chat_wtp_get_api_url();
            printf(
                '<input type="url" name="chat_wtp_api_url" value="%s" class="regular-text" placeholder="http://localhost:3001" />',
                esc_attr($value)
            );
        },
        'chat-wtp',
        'chat_wtp_main'
    );
}
add_action('admin_init', 'chat_wtp_register_settings');

function chat_wtp_add_menu(): void {
    add_options_page(
        __('Chat WTP', 'chat-wtp'),
        __('Chat WTP', 'chat-wtp'),
        'manage_options',
        'chat-wtp',
        'chat_wtp_settings_page'
    );
}
add_action('admin_menu', 'chat_wtp_add_menu');

function chat_wtp_settings_page(): void {
    if (!current_user_can('manage_options')) {
        return;
    }
    ?>
    <div class="wrap">
        <h1><?php echo esc_html(get_admin_page_title()); ?></h1>
        <form action="options.php" method="post">
            <?php
            settings_fields('chat_wtp_settings');
            do_settings_sections('chat-wtp');
            submit_button();
            ?>
        </form>
    </div>
    <?php
}

function chat_wtp_enqueue_assets(): void {
    $script_path = CHAT_WTP_PLUGIN_DIR . 'assets/chat-widget.js';
    if (!file_exists($script_path)) {
        return;
    }

    wp_enqueue_script(
        'chat-wtp-widget',
        CHAT_WTP_PLUGIN_URL . 'assets/chat-widget.js',
        [],
        CHAT_WTP_VERSION,
        true
    );

    wp_add_inline_script(
        'chat-wtp-widget',
        'window.chatWtpConfig = ' . wp_json_encode(['apiUrl' => chat_wtp_get_api_url()]) . ';',
        'before'
    );
}

function chat_wtp_render_widget(): void {
    chat_wtp_enqueue_assets();
}

function chat_wtp_shortcode(): string {
    chat_wtp_enqueue_assets();
    return '<div id="chat-wtp-mount"></div>';
}
add_shortcode('chat_wtp', 'chat_wtp_shortcode');

function chat_wtp_footer_widget(): void {
    if (is_admin()) {
        return;
    }
    chat_wtp_enqueue_assets();
}
add_action('wp_footer', 'chat_wtp_footer_widget');
