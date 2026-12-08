import { Link } from "react-router-dom";

import UserReputation from "../components/reviews/UserReputation";
import { useEffect, useState } from "react";

import { authApi } from "../api/authApi";
import useAuth from "../hooks/useAuth";
import Loading from "../components/common/Loading";
import ErrorMessage from "../components/common/ErrorMessage";
import { getErrorMessage } from "../utils/errors";

const EMPTY_FORM = {
  first_name: "",
  last_name: "",
  bio: "",
  city: "",
  country: "",
  phone_number: "",
};

const USER_FIELDS = [
  { name: "first_name", label: "First name" },
  { name: "last_name", label: "Last name" },
];

const PROFILE_FIELDS = [
  { name: "bio", label: "Bio" },
  { name: "city", label: "City" },
  { name: "country", label: "Country" },
  { name: "phone_number", label: "Phone number" },
];

function getProfileFields(profile) {
  return {
    first_name: profile.user.first_name ?? "",
    last_name: profile.user.last_name ?? "",
    bio: profile.bio ?? "",
    city: profile.city ?? "",
    country: profile.country ?? "",
    phone_number: profile.phone_number ?? "",
  };
}

export default function Profile() {
  const { user, refreshUser } = useAuth();

  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [avatar, setAvatar] = useState(null);

  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    authApi
      .getProfile()
      .then(({ data }) => {
        setProfile(data);
        setForm(getProfileFields(data));
      })
      .catch((error) => setError(getErrorMessage(error)))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!success) {
      return;
    }

    const timer = setTimeout(() => {
      setSuccess("");
    }, 3000);

    return () => clearTimeout(timer);
  }, [success]);

  function handleEdit() {
    setForm(getProfileFields(profile));
    setAvatar(null);
    setError("");
    setSuccess("");
    setIsEditing(true);
  }

  function handleCancel() {
    setForm(getProfileFields(profile));
    setAvatar(null);
    setError("");
    setIsEditing(false);
  }

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setSaving(true);
    setError("");
    setSuccess("");

    const { first_name, last_name, ...profileFields } = form;

    const data = new FormData();

    Object.entries(profileFields).forEach(([key, value]) => {
      data.append(key, value);
    });

    if (avatar) {
      data.append("avatar", avatar);
    }

    try {
      await authApi.updateCurrentUser({
        first_name,
        last_name,
      });

      await refreshUser();

      const response = await authApi.updateProfile(data);

      setProfile(response.data);
      setForm(getProfileFields(response.data));
      setAvatar(null);

      setIsEditing(false);
      setSuccess("Profile updated successfully.");
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <Loading />;
  }

  if (!profile) {
    return (
      <section className="form-card profile-card">
        <ErrorMessage message={error || "Unable to load profile."} />
      </section>
    );
  }

  return (
    <section className="form-card profile-card">
      <h1>{isEditing ? "Edit profile" : "My profile"}</h1>

      <div className="profile-header">
        {profile.avatar && (
          <img className="avatar" src={profile.avatar} alt="Profile avatar" />
        )}

        <div className="profile-identity">
          <h2>{user.full_name}</h2>
          <p>BorrowHub member</p>
        </div>
      </div>

      <UserReputation userId={user.id} />

      <div className="actions">
        <Link className="button secondary" to="/my-reviews">
          My reviews
        </Link>

        <Link className="button secondary" to="/favorites">
          My favorites
        </Link>
      </div>

      <ErrorMessage message={error} />

      {success && <p className="success-message">{success}</p>}

      {isEditing ? (
        <form onSubmit={handleSubmit}>
          <label>
            Avatar
            <input
              type="file"
              accept="image/*"
              disabled={saving}
              onChange={(event) => setAvatar(event.target.files[0] ?? null)}
            />
          </label>

          {USER_FIELDS.map(({ name, label }) => (
            <label key={name}>
              {label}

              <input
                type="text"
                name={name}
                value={form[name]}
                onChange={handleChange}
                maxLength={100}
                required
                disabled={saving}
              />
            </label>
          ))}

          {PROFILE_FIELDS.map(({ name, label }) => (
            <label key={name}>
              {label}

              {name === "bio" ? (
                <textarea
                  name={name}
                  value={form[name]}
                  onChange={handleChange}
                  maxLength={500}
                  rows={4}
                  disabled={saving}
                />
              ) : (
                <input
                  type={name === "phone_number" ? "tel" : "text"}
                  name={name}
                  value={form[name]}
                  onChange={handleChange}
                  maxLength={name === "phone_number" ? 30 : 100}
                  disabled={saving}
                />
              )}
            </label>
          ))}

          <div className="actions profile-actions">
            <button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save profile"}
            </button>

            <button
              type="button"
              className="secondary"
              onClick={handleCancel}
              disabled={saving}
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <>
          <div className="profile-information">
            <h2>Personal information</h2>

            <div className="profile-details">
              {USER_FIELDS.map(({ name, label }) => (
                <div className="profile-detail" key={name}>
                  <h3>{label}</h3>
                  <p>{user[name] || "Not provided"}</p>
                </div>
              ))}

              <div className="profile-detail full-width">
                <h3>Email address</h3>
                <p>{user.email}</p>
              </div>

              {PROFILE_FIELDS.map(({ name, label }) => (
                <div
                  key={name}
                  className={`profile-detail ${
                    name === "bio" || name === "phone_number"
                      ? "full-width"
                      : ""
                  }`}
                >
                  <h3>{label}</h3>
                  <p>{profile[name] || "Not provided"}</p>
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            className="profile-edit-button"
            onClick={handleEdit}
            disabled={saving}
          >
            Edit profile
          </button>
        </>
      )}
    </section>
  );
}
