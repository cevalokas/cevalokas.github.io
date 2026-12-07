# Run with: bundle exec ruby scripts/build.rb
# Provider-neutral build: only the generated _site directory is deployed.
require 'tempfile'
require 'yaml'
require 'uri'
require 'rbconfig'

Dir.chdir(File.expand_path('..', __dir__)) do
  overrides = {}
  if ENV.key?('SITE_URL')
    url = ENV.fetch('SITE_URL').sub(%r{/+$}, '')
    uri = URI.parse(url)
    abort 'SITE_URL must be an http(s) origin, without a path, query, or fragment.' unless
      %w[http https].include?(uri.scheme) && uri.host && uri.path.empty? && !uri.query && !uri.fragment && !uri.userinfo
    overrides['url'] = url
  end
  if ENV.key?('SITE_BASEURL')
    base = ENV.fetch('SITE_BASEURL').sub(%r{/+$}, '')
    abort 'SITE_BASEURL must be empty or a path such as /blog.' unless
      base.empty? || base.match?(%r{\A/[A-Za-z0-9_-]+(?:/[A-Za-z0-9_-]+)*\z})
    overrides['baseurl'] = base
  end
  ENV['JEKYLL_ENV'] ||= 'production'
  Tempfile.create(['blog-config-', '.yml']) do |config|
    config.write(overrides.to_yaml)
    config.flush
    success = system(RbConfig.ruby, '-S', 'jekyll', 'build', '--config', "_config.yml,#{config.path}")
    exit(success ? 0 : 1)
  end
end
